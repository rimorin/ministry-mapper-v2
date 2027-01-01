import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const storedToken = vi.hoisted(() => ({ isValid: false }));

// Mock the pocketbase npm package so the module-level `new PocketBase(...)` call
// doesn't error out in the test environment (no real URL available).
vi.mock("pocketbase", async (importOriginal) => {
  const PocketBaseMock = function () {
    return {
      authStore: {
        onChange: vi.fn(),
        clear: vi.fn(),
        record: null,
        isValid: storedToken.isValid
      },
      collection: vi.fn().mockReturnThis(),
      send: vi.fn(),
      beforeSend: null,
      autoCancellation: vi.fn(),
      autoClearAuthStore: vi.fn(),
      listAuthMethods: vi.fn(),
      authWithOAuth2Code: vi.fn(),
      authWithOTP: vi.fn(),
      authRefresh: vi.fn(),
      subscribe: vi.fn()
    };
  };
  return {
    ...(await importOriginal<typeof import("pocketbase")>()),
    default: PocketBaseMock
  };
});

import {
  authenticateOTP,
  cleanupSession,
  refreshAuth,
  withRetry,
  pb,
  startOAuth2Flow,
  completeOAuth2Flow,
  oauth2ProviderOffered,
  setupRealtimeListener
} from "./pocketbase";
import { OAUTH2_PENDING_KEY } from "./constants";
import { clearSavedMaps } from "./smartsync";

vi.mock("./smartsync", () => ({
  clearSavedMaps: vi.fn().mockResolvedValue(undefined)
}));

describe("withRetry", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    // Pin Math.random to 1 so jitter is fully deterministic:
    // delay = 1 * min(baseDelay * 2^attempt, maxDelay) = full backoff each time.
    vi.spyOn(Math, "random").mockReturnValue(1);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  // ─── Success ────────────────────────────────────────────────────────────────

  describe("success", () => {
    it("returns the result immediately when fn succeeds on the first attempt", async () => {
      const fn = vi.fn().mockResolvedValue("ok");
      const result = await withRetry(fn, 3, 100);
      expect(result).toBe("ok");
      expect(fn).toHaveBeenCalledTimes(1);
    });

    it("returns the result when fn succeeds after an initial transient failure", async () => {
      const fn = vi
        .fn()
        .mockRejectedValueOnce({ status: 503 })
        .mockResolvedValue("recovered");

      const promise = withRetry(fn, 3, 100);
      await vi.runAllTimersAsync();
      expect(await promise).toBe("recovered");
      expect(fn).toHaveBeenCalledTimes(2);
    });
  });

  // ─── Transient errors (must retry) ──────────────────────────────────────────

  describe("transient errors — retries up to the retry limit", () => {
    it.each([
      ["network failure (status 0, !isAbort)", { status: 0, isAbort: false }],
      ["request timeout (408)", { status: 408 }],
      ["rate limited (429)", { status: 429 }],
      ["internal server error (500)", { status: 500 }],
      ["bad gateway (502)", { status: 502 }],
      ["service unavailable (503)", { status: 503 }],
      ["gateway timeout (504)", { status: 504 }]
    ])("%s", async (_, error) => {
      const fn = vi.fn().mockRejectedValue(error);

      const promise = withRetry(fn, 3, 100);
      promise.catch(() => {}); // prevent unhandled rejection before our assertion attaches
      await vi.runAllTimersAsync();

      await expect(promise).rejects.toEqual(error);
      expect(fn).toHaveBeenCalledTimes(3);
    });
  });

  // ─── Non-transient errors (must NOT retry) ──────────────────────────────────

  describe("non-transient errors — throws immediately without retrying", () => {
    it.each([
      ["intentional abort (status 0, isAbort)", { status: 0, isAbort: true }],
      ["bad request (400)", { status: 400 }],
      ["unauthorized (401)", { status: 401 }],
      ["forbidden (403)", { status: 403 }],
      ["not found (404)", { status: 404 }],
      ["validation error (422)", { status: 422 }]
    ])("%s", async (_, error) => {
      const fn = vi.fn().mockRejectedValue(error);

      await expect(withRetry(fn, 3, 100)).rejects.toEqual(error);
      expect(fn).toHaveBeenCalledTimes(1);
    });
  });

  // ─── Retry count ────────────────────────────────────────────────────────────

  describe("retry count", () => {
    it("respects a custom retries parameter", async () => {
      const fn = vi.fn().mockRejectedValue({ status: 500 });

      const promise = withRetry(fn, 5, 100);
      promise.catch(() => {});
      await vi.runAllTimersAsync();

      await expect(promise).rejects.toBeDefined();
      expect(fn).toHaveBeenCalledTimes(5);
    });

    it("does not retry at all when retries is 1", async () => {
      const fn = vi.fn().mockRejectedValue({ status: 503 });

      const promise = withRetry(fn, 1, 100);
      promise.catch(() => {});
      await vi.runAllTimersAsync();

      await expect(promise).rejects.toBeDefined();
      expect(fn).toHaveBeenCalledTimes(1);
    });

    it("treats retries <= 0 as a single attempt", async () => {
      const fn = vi.fn().mockRejectedValue({ status: 400 });

      await expect(withRetry(fn, 0, 100)).rejects.toEqual({ status: 400 });
      expect(fn).toHaveBeenCalledTimes(1);
    });
  });

  // ─── Delay behaviour ────────────────────────────────────────────────────────

  describe("delay behaviour", () => {
    it("uses exponential backoff — each delay doubles the previous", async () => {
      const delays: number[] = [];
      vi.spyOn(global, "setTimeout").mockImplementation(
        (fn: TimerHandler, delay?: number) => {
          delays.push(delay as number);
          (fn as () => void)();
          return 0 as unknown as ReturnType<typeof setTimeout>;
        }
      );

      const fn = vi.fn().mockRejectedValue({ status: 500 });
      const promise = withRetry(fn, 3, 100, 10_000);
      await promise.catch(() => {});

      // 3 attempts, delay only between attempts (not after the last one):
      // attempt 0→1: 100ms, attempt 1→2: 200ms
      expect(delays).toEqual([100, 200]);
    });

    it("caps the delay at maxDelay", async () => {
      const delays: number[] = [];
      vi.spyOn(global, "setTimeout").mockImplementation(
        (fn: TimerHandler, delay?: number) => {
          delays.push(delay as number);
          (fn as () => void)();
          return 0 as unknown as ReturnType<typeof setTimeout>;
        }
      );

      // baseDelay=10_000 would exceed maxDelay=500 from attempt 0 onwards
      const fn = vi.fn().mockRejectedValue({ status: 500 });
      const promise = withRetry(fn, 3, 10_000, 500);
      await promise.catch(() => {});

      delays.forEach((d) => expect(d).toBeLessThanOrEqual(500));
    });

    it("applies full jitter — delay is a random fraction of the backoff window", async () => {
      const delays: number[] = [];
      vi.spyOn(global, "setTimeout").mockImplementation(
        (fn: TimerHandler, delay?: number) => {
          delays.push(delay as number);
          (fn as () => void)();
          return 0 as unknown as ReturnType<typeof setTimeout>;
        }
      );

      // With Math.random()=0.5 the delay should be half the full backoff
      vi.spyOn(Math, "random").mockReturnValue(0.5);
      const fn = vi.fn().mockRejectedValue({ status: 500 });
      const promise = withRetry(fn, 3, 100, 10_000);
      await promise.catch(() => {});

      // 0.5*(100*2^0)=50, 0.5*(100*2^1)=100 — no delay after last attempt
      expect(delays).toEqual([50, 100]);
    });

    it("skips the delay after the final failed attempt", async () => {
      const delays: number[] = [];
      vi.spyOn(global, "setTimeout").mockImplementation(
        (fn: TimerHandler, delay?: number) => {
          delays.push(delay as number);
          (fn as () => void)();
          return 0 as unknown as ReturnType<typeof setTimeout>;
        }
      );

      const fn = vi.fn().mockRejectedValue({ status: 500 });
      const promise = withRetry(fn, 3, 100, 10_000);
      await promise.catch(() => {});

      // retries=3 → 3 attempts → 2 inter-attempt delays, NOT 3
      expect(delays).toHaveLength(2);
    });
  });
});

describe("the device's sign-in mark", () => {
  const users = pb as unknown as Record<
    "authWithOTP" | "authRefresh",
    ReturnType<typeof vi.fn>
  >;
  const sentDevice = () => users.authWithOTP.mock.lastCall?.[2].body.device;

  beforeEach(() => localStorage.clear());

  it("is kept from a refresh or a sign-in and sent with the next code", async () => {
    users.authRefresh.mockResolvedValue({ meta: { device: "first" } });
    users.authWithOTP.mockResolvedValue({ meta: { device: "second" } });

    await refreshAuth();
    await authenticateOTP("otp-1", "123456");
    expect(sentDevice()).toBe("first");
    await authenticateOTP("otp-2", "123456");
    expect(sentDevice()).toBe("second");
  });

  it("outlives a sign-out, so a stranger's tries do not lock this phone", async () => {
    users.authWithOTP.mockResolvedValue({ meta: { device: "first" } });
    await authenticateOTP("otp-1", "123456");
    cleanupSession();
    await authenticateOTP("otp-2", "123456");
    expect(sentDevice()).toBe("first");
  });

  it("is not needed, as a backend not yet updated sends none", async () => {
    users.authWithOTP.mockResolvedValue({});
    await authenticateOTP("otp-1", "123456");
    await authenticateOTP("otp-2", "123456");
    expect(sentDevice()).toBeNull();
  });
});

describe("stored sign-in at start-up", () => {
  const load = async (isValid: boolean) => {
    storedToken.isValid = isValid;
    vi.resetModules();
    const { pb: fresh } = await import("./pocketbase");
    return fresh.authStore.clear;
  };

  afterEach(() => {
    storedToken.isValid = false;
  });

  it("drops an expired token so share links are not refused", async () => {
    expect(await load(false)).toHaveBeenCalledOnce();
  });

  it("keeps a valid token", async () => {
    expect(await load(true)).not.toHaveBeenCalled();
  });
});

describe("afterSend interceptor", () => {
  beforeEach(() => {
    vi.mocked(pb.authStore.clear).mockClear();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (pb.authStore as any).record = null;
  });

  const fakeResponse = (status: number) => ({ status }) as Response;
  const adminOptions = { headers: {} };
  const publisherOptions = { headers: { "link-id": "abc123" } };

  it("clears authStore on 401 when admin is logged in", () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (pb.authStore as any).record = { id: "admin123" };

    pb.afterSend!(fakeResponse(401), {}, adminOptions);

    expect(pb.authStore.clear).toHaveBeenCalledOnce();
  });

  const refused = { status: 401, message: "", data: {} };

  it.each([
    ["deletes", "PocketBase refuses a token in date", 86_400, refused, 1],
    ["keeps", "the token ran out", -60, refused, 0],
    ["keeps", "a slow clock hides that it ran out", 300, refused, 0],
    ["keeps", "one map is refused", 86_400, { error: "Unauthorized" }, 0]
  ])("%s saved maps when %s", (_verb, _when, secondsLeft, body, calls) => {
    vi.mocked(clearSavedMaps).mockClear();
    const exp = Math.floor(Date.now() / 1000) + secondsLeft;
    Object.assign(pb.authStore, {
      record: { id: "admin123" },
      token: `h.${btoa(JSON.stringify({ exp }))}.s`
    });

    pb.afterSend!(fakeResponse(401), body, publisherOptions);
    expect(clearSavedMaps).not.toHaveBeenCalled();

    pb.afterSend!(fakeResponse(401), body, adminOptions);
    expect(clearSavedMaps).toHaveBeenCalledTimes(calls);
  });

  it("does not clear authStore on 401 when no admin is logged in", () => {
    pb.afterSend!(fakeResponse(401), {}, adminOptions);

    expect(pb.authStore.clear).not.toHaveBeenCalled();
  });

  it("does not clear authStore on 401 when the request carries the publisher security header", () => {
    // Simulates: admin logged in on another tab → their JWT is in localStorage →
    // map page reads it → publisher link returns 401 → must NOT log out the admin
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (pb.authStore as any).record = { id: "admin123" };

    pb.afterSend!(fakeResponse(401), {}, publisherOptions);

    expect(pb.authStore.clear).not.toHaveBeenCalled();
  });

  it("does not clear authStore for non-401 responses even when admin is logged in", () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (pb.authStore as any).record = { id: "admin123" };

    pb.afterSend!(fakeResponse(200), {}, adminOptions);
    pb.afterSend!(fakeResponse(403), {}, adminOptions);
    pb.afterSend!(fakeResponse(500), {}, adminOptions);

    expect(pb.authStore.clear).not.toHaveBeenCalled();
  });

  it("returns data unchanged", () => {
    const data = { items: [1, 2, 3] };
    const result = pb.afterSend!(fakeResponse(200), data, adminOptions);
    expect(result).toBe(data);
  });
});

describe("OAuth2 redirect flow", () => {
  const googleProvider = {
    name: "google",
    displayName: "Google",
    state: "state123",
    authURL:
      "https://accounts.google.com/o/oauth2/auth?client_id=x&state=state123&redirect_uri=",
    codeVerifier: "verifier123",
    codeChallenge: "challenge123",
    codeChallengeMethod: "S256"
  };

  const collection = () => pb.collection("users");
  const assign = vi.fn();
  const realLocation = window.location;

  beforeEach(() => {
    localStorage.clear();
    assign.mockClear();
    vi.mocked(collection().listAuthMethods).mockReset();
    vi.mocked(collection().authWithOAuth2Code).mockReset();
    // jsdom's location cannot navigate; swap in a stub that records the target.
    Object.defineProperty(window, "location", {
      value: { origin: "https://app.test", assign },
      writable: true
    });
  });

  afterEach(() => {
    Object.defineProperty(window, "location", {
      value: realLocation,
      writable: true
    });
  });

  describe("startOAuth2Flow", () => {
    it("parks the handshake and navigates to the provider", async () => {
      vi.mocked(collection().listAuthMethods).mockResolvedValue({
        oauth2: { enabled: true, providers: [googleProvider] }
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      } as any);

      await startOAuth2Flow("google");

      expect(JSON.parse(localStorage.getItem(OAUTH2_PENDING_KEY)!)).toEqual({
        provider: "google",
        state: "state123",
        codeVerifier: "verifier123",
        redirectURL: "https://app.test/auth/callback"
      });
      expect(assign).toHaveBeenCalledWith(
        `${googleProvider.authURL}https://app.test/auth/callback`
      );
    });

    it("sends Apple's reply to the backend, which a page here cannot receive", async () => {
      const appleProvider = {
        ...googleProvider,
        name: "apple",
        authURL: "https://appleid.apple.com/auth/authorize?redirect_uri="
      };
      vi.mocked(collection().listAuthMethods).mockResolvedValue({
        oauth2: { enabled: true, providers: [googleProvider, appleProvider] }
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      } as any);

      vi.stubEnv("VITE_POCKETBASE_URL", "https://be.test/");

      await startOAuth2Flow("apple");
      vi.unstubAllEnvs();

      const parked = JSON.parse(localStorage.getItem(OAUTH2_PENDING_KEY)!);
      expect(parked.provider).toBe("apple");
      expect(parked.redirectURL).toBe("https://be.test/auth/apple/callback");
      expect(assign).toHaveBeenCalledWith(
        appleProvider.authURL + parked.redirectURL
      );
    });

    it("throws and navigates nowhere when the provider is not configured", async () => {
      vi.mocked(collection().listAuthMethods).mockResolvedValue({
        oauth2: { enabled: true, providers: [] }
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      } as any);

      await expect(startOAuth2Flow("google")).rejects.toThrow(
        'Missing or invalid provider "google".'
      );
      expect(localStorage.getItem(OAUTH2_PENDING_KEY)).toBeNull();
      expect(assign).not.toHaveBeenCalled();
    });
  });

  describe("oauth2ProviderOffered", () => {
    it("follows what the backend has switched on", async () => {
      vi.mocked(collection().listAuthMethods).mockResolvedValue({
        oauth2: { enabled: true, providers: [googleProvider] }
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      } as any);

      await expect(oauth2ProviderOffered("google")).resolves.toBe(true);
      await expect(oauth2ProviderOffered("apple")).resolves.toBe(false);
    });

    it("reads a failure as not offered", async () => {
      vi.mocked(collection().listAuthMethods).mockRejectedValue(
        new Error("offline")
      );

      await expect(oauth2ProviderOffered("apple")).resolves.toBe(false);
    });
  });

  describe("completeOAuth2Flow", () => {
    const park = () =>
      localStorage.setItem(
        OAUTH2_PENDING_KEY,
        JSON.stringify({
          provider: "google",
          state: "state123",
          codeVerifier: "verifier123",
          redirectURL: "https://app.test/auth/callback"
        })
      );

    it("exchanges the code with the parked verifier and clears the handshake", async () => {
      park();

      await expect(completeOAuth2Flow("code123", "state123")).resolves.toBe(
        "google"
      );

      expect(collection().authWithOAuth2Code).toHaveBeenCalledWith(
        "google",
        "code123",
        "verifier123",
        "https://app.test/auth/callback",
        undefined,
        { requestKey: "oauth2-code" }
      );
      expect(localStorage.getItem(OAUTH2_PENDING_KEY)).toBeNull();
    });

    it("gives a new account the name the provider sent with its reply", async () => {
      park();

      await completeOAuth2Flow("code123", "state123", "Mei Ling Tan");

      expect(collection().authWithOAuth2Code).toHaveBeenCalledWith(
        "google",
        "code123",
        "verifier123",
        "https://app.test/auth/callback",
        { name: "Mei Ling Tan" },
        { requestKey: "oauth2-code" }
      );
    });

    it("rejects a mismatched state without exchanging", async () => {
      park();

      await expect(completeOAuth2Flow("code123", "tampered")).rejects.toThrow(
        "State parameters don't match."
      );
      expect(collection().authWithOAuth2Code).not.toHaveBeenCalled();
    });

    it("resolves null when no handshake was parked", async () => {
      await expect(
        completeOAuth2Flow("code123", "state123")
      ).resolves.toBeNull();
      expect(collection().authWithOAuth2Code).not.toHaveBeenCalled();
    });
  });
});

describe("setupRealtimeListener", () => {
  it("swallows an unsubscribe rejection from a dead SSE client", async () => {
    // Not vi.fn: it handles returned promises, masking the rejection.
    let unsubscribed = false;
    vi.mocked(pb.collection("maps").subscribe).mockResolvedValue(() => {
      unsubscribed = true;
      return Promise.reject(new Error("Invalid realtime client."));
    });

    const unsubscribe = await setupRealtimeListener("maps", vi.fn());

    unsubscribe();
    expect(unsubscribed).toBe(true);
  });
});

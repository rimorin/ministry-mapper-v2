import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { callFunction, account, backend } = vi.hoisted(() => ({
  callFunction: vi.fn(),
  account: { id: "user-a" },
  backend: { key: "BBBB" }
}));

vi.mock("./pocketbase", () => ({ callFunction, getUser: () => account.id }));

const KEY = "BBBB";

interface FakeSubscription {
  endpoint: string;
  options: { applicationServerKey: ArrayBuffer | null };
  toJSON: () => unknown;
  unsubscribe: ReturnType<typeof vi.fn>;
}

const subscriptionFor = (
  key: string,
  endpoint = "https://web.push.apple.com/x"
) => {
  const bytes = Uint8Array.from(
    atob(key.replace(/-/g, "+").replace(/_/g, "/")),
    (char) => char.charCodeAt(0)
  );
  const subscription: FakeSubscription = {
    endpoint,
    options: { applicationServerKey: bytes.buffer },
    toJSON: () => ({ endpoint, keys: { p256dh: "p", auth: "a" } }),
    unsubscribe: vi.fn().mockResolvedValue(true)
  };
  return subscription;
};

const device = {
  permission: "default" as NotificationPermission,
  answer: "granted" as NotificationPermission,
  subscription: null as FakeSubscription | null,
  subscribe: vi.fn()
};

const install = ({ supported = true } = {}) => {
  const pushManager = {
    getSubscription: vi.fn(async () => device.subscription),
    subscribe: device.subscribe
  };
  const registration = { pushManager };
  if (supported) {
    vi.stubGlobal("PushManager", function PushManager() {});
    vi.stubGlobal("Notification", {
      get permission() {
        return device.permission;
      },
      requestPermission: vi.fn(async () => {
        device.permission = device.answer;
        return device.answer;
      })
    });
    Object.defineProperty(navigator, "serviceWorker", {
      configurable: true,
      value: {
        getRegistration: vi.fn(async () => registration),
        ready: Promise.resolve(registration)
      }
    });
  }
  return pushManager;
};

const load = () => import("./push");

describe("push", () => {
  beforeEach(() => {
    vi.resetModules();
    callFunction
      .mockReset()
      .mockImplementation(async (path: string) =>
        path === "/push/key" ? { key: backend.key } : undefined
      );
    account.id = "user-a";
    backend.key = KEY;
    localStorage.clear();
    device.permission = "default";
    device.answer = "granted";
    device.subscription = null;
    device.subscribe.mockReset().mockImplementation(async () => {
      device.subscription = subscriptionFor(KEY);
      return device.subscription;
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    Reflect.deleteProperty(navigator, "serviceWorker");
    vi.useRealTimers();
  });

  it("asks the backend for its key once, and again after a failure", async () => {
    install();
    callFunction.mockRejectedValueOnce(new Error("offline"));
    const { readPushState } = await load();

    expect(await readPushState()).toBe("unavailable");
    expect(await readPushState()).toBe("off");
    expect(await readPushState()).toBe("off");
    expect(callFunction).toHaveBeenCalledTimes(2);
  });

  describe("readPushState", () => {
    it("offers nothing where the backend has no key", async () => {
      install();
      backend.key = "";
      const { readPushState } = await load();
      expect(await readPushState()).toBe("unavailable");
    });

    it("asks for the Home Screen app on an iPhone browser tab", async () => {
      vi.spyOn(navigator, "userAgent", "get").mockReturnValue(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 18_4 like Mac OS X)"
      );
      const { readPushState } = await load();
      expect(await readPushState()).toBe("install");
    });

    it("offers nothing on a browser without push", async () => {
      const { readPushState } = await load();
      expect(await readPushState()).toBe("unavailable");
    });

    it("offers nothing without a service worker", async () => {
      install();
      vi.mocked(navigator.serviceWorker.getRegistration).mockResolvedValue(
        undefined
      );
      const { readPushState } = await load();
      expect(await readPushState()).toBe("unavailable");
    });

    it("reports blocked, off and on", async () => {
      install();
      const { readPushState } = await load();

      device.permission = "denied";
      expect(await readPushState()).toBe("blocked");

      device.permission = "default";
      expect(await readPushState()).toBe("off");

      device.permission = "granted";
      device.subscription = subscriptionFor(KEY);
      localStorage.setItem("mm-push-owner", "user-a");
      expect(await readPushState()).toBe("on");
    });

    it("reports off for a subscription made with an older key", async () => {
      install();
      device.permission = "granted";
      device.subscription = subscriptionFor("AAAA");
      localStorage.setItem("mm-push-owner", "user-a");
      const { readPushState } = await load();

      expect(await readPushState()).toBe("off");
    });

    it("reports off for the next account on a shared phone", async () => {
      install();
      device.permission = "granted";
      device.subscription = subscriptionFor(KEY);
      localStorage.setItem("mm-push-owner", "user-a");
      account.id = "user-b";
      const { readPushState } = await load();

      expect(await readPushState()).toBe("off");
    });
  });

  describe("turnOnPush", () => {
    it("subscribes with the backend's key and saves the subscription", async () => {
      install();
      const { turnOnPush } = await load();

      expect(await turnOnPush()).toBe("on");

      expect(device.subscribe).toHaveBeenCalledWith({
        userVisibleOnly: true,
        applicationServerKey: Uint8Array.from(atob(KEY), (char) =>
          char.charCodeAt(0)
        )
      });
      expect(callFunction).toHaveBeenCalledWith(
        "/push/subscribe",
        expect.objectContaining({
          body: expect.objectContaining({
            endpoint: "https://web.push.apple.com/x"
          })
        })
      );
      expect(localStorage.getItem("mm-push-owner")).toBe("user-a");
    });

    it("stops when permission is refused", async () => {
      install();
      device.answer = "denied";
      const { turnOnPush } = await load();

      expect(await turnOnPush()).toBe("blocked");
      expect(device.subscribe).not.toHaveBeenCalled();
      expect(callFunction).not.toHaveBeenCalled();
    });

    it("replaces a subscription made with an older key", async () => {
      install();
      const old = subscriptionFor("AAAA", "https://web.push.apple.com/old");
      device.subscription = old;
      const { turnOnPush } = await load();

      await turnOnPush();

      expect(old.unsubscribe).toHaveBeenCalled();
      expect(device.subscribe).toHaveBeenCalled();
    });
  });

  it("cancels the phone's subscription before telling the backend", async () => {
    install();
    const subscription = subscriptionFor(KEY);
    device.subscription = subscription;
    const order: string[] = [];
    subscription.unsubscribe.mockImplementation(async () => {
      order.push("phone");
      return true;
    });
    callFunction.mockImplementation(async () => {
      order.push("backend");
    });
    const { turnOffPush } = await load();

    await turnOffPush();

    expect(order).toEqual(["phone", "backend"]);
    expect(callFunction).toHaveBeenCalledWith(
      "/push/unsubscribe",
      expect.objectContaining({
        body: { endpoint: "https://web.push.apple.com/x" }
      })
    );
  });

  it("turns off on the phone even when the backend is unreachable", async () => {
    install();
    const subscription = subscriptionFor(KEY);
    device.subscription = subscription;
    callFunction.mockRejectedValue(new Error("offline"));
    const { turnOffPush } = await load();

    await expect(turnOffPush()).resolves.toBeUndefined();
    expect(subscription.unsubscribe).toHaveBeenCalled();
  });

  it("saves the subscription again once a visit", async () => {
    install();
    device.subscription = subscriptionFor(KEY);
    const { resyncPush } = await load();

    await Promise.all([resyncPush(), resyncPush()]);
    await resyncPush();

    expect(
      callFunction.mock.calls.filter(([path]) => path === "/push/subscribe")
    ).toHaveLength(1);
  });

  it("tries the save again on the next visit to the screen after a failure", async () => {
    install();
    device.subscription = subscriptionFor(KEY);
    callFunction.mockRejectedValueOnce(new Error("offline"));
    const { resyncPush } = await load();

    await resyncPush();
    await resyncPush();
    await resyncPush();

    expect(
      callFunction.mock.calls.filter(([path]) => path === "/push/subscribe")
    ).toHaveLength(2);
  });

  it("cancels an earlier account's subscription when someone else signs in", async () => {
    install();
    const subscription = subscriptionFor(KEY);
    device.subscription = subscription;
    localStorage.setItem("mm-push-owner", "user-a");
    const { releaseEarlierAccount } = await load();

    await releaseEarlierAccount("user-a");
    expect(subscription.unsubscribe).not.toHaveBeenCalled();

    await releaseEarlierAccount("user-b");
    expect(subscription.unsubscribe).toHaveBeenCalled();
    expect(localStorage.getItem("mm-push-owner")).toBeNull();
  });
});

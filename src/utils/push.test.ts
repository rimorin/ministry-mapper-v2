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

  describe("shared state", () => {
    const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
    const returnToApp = () =>
      document.dispatchEvent(new Event("visibilitychange"));
    const saves = () =>
      callFunction.mock.calls.filter(([path]) => path === "/push/subscribe");
    const pushIsOn = () => {
      install();
      device.permission = "granted";
      device.subscription = subscriptionFor(KEY);
      localStorage.setItem("mm-push-owner", account.id);
    };

    beforeEach(() => {
      vi.spyOn(document, "visibilityState", "get").mockReturnValue("visible");
    });

    it("tells every card, and reads again when the app comes back", async () => {
      install();
      device.permission = "denied";
      const { getPushState, subscribePush } = await load();
      const first = vi.fn();
      const second = vi.fn();
      const stops = [subscribePush(first), subscribePush(second)];
      await settle();

      expect(getPushState()).toBe("blocked");
      expect(first).toHaveBeenCalled();
      expect(second).toHaveBeenCalled();

      device.permission = "default";
      returnToApp();
      await settle();
      expect(getPushState()).toBe("off");
      stops.forEach((stop) => stop());
    });

    it("shows a change made in one card in the others", async () => {
      install();
      const { getPushState, subscribePush, turnOnPush } = await load();
      const stop = subscribePush(() => {});
      await settle();

      await turnOnPush();
      expect(getPushState()).toBe("on");
      stop();
    });

    it("keeps the newest read when two overlap", async () => {
      const pushManager = install();
      const { getPushState, refreshPushState, subscribePush } = await load();
      const stop = subscribePush(() => {});
      await settle();

      let finishOlder = (_: FakeSubscription) => {};
      let finishNewer = (_: null) => {};
      pushManager.getSubscription
        .mockImplementationOnce(
          () => new Promise((resolve) => (finishOlder = resolve))
        )
        .mockImplementationOnce(
          () => new Promise((resolve) => (finishNewer = resolve))
        );
      device.permission = "granted";
      localStorage.setItem("mm-push-owner", account.id);
      const older = refreshPushState();
      await settle();
      const newer = refreshPushState();
      await settle();

      finishOlder(subscriptionFor(KEY));
      await older;
      finishNewer(null);
      await newer;
      expect(getPushState()).toBe("off");
      stop();
    });

    it("starts from a fresh read once the last card goes", async () => {
      install();
      device.permission = "denied";
      const { getPushState, subscribePush } = await load();
      const stop = subscribePush(() => {});
      await settle();

      stop();
      expect(getPushState()).toBe("checking");
    });

    it("saves the subscription again once a visit", async () => {
      pushIsOn();
      const { getPushState, subscribePush } = await load();
      const stop = subscribePush(() => {});
      await settle();
      returnToApp();
      await settle();

      expect(getPushState()).toBe("on");
      expect(saves()).toHaveLength(1);
      stop();
    });

    it("tries the save again when the app comes back after a failure", async () => {
      pushIsOn();
      callFunction.mockImplementation(async (path: string) => {
        if (path === "/push/key") return { key: backend.key };
        if (saves().length === 1) throw new Error("offline");
      });
      const { subscribePush } = await load();
      const stop = subscribePush(() => {});
      await settle();
      returnToApp();
      await settle();
      returnToApp();
      await settle();

      expect(saves()).toHaveLength(2);
      stop();
    });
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

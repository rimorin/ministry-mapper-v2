import { afterEach, describe, expect, it, vi } from "vitest";

const { order, turnOffPush } = vi.hoisted(() => ({
  order: [] as string[],
  turnOffPush: vi.fn()
}));

vi.mock("./push", () => ({ turnOffPush }));
vi.mock("./pocketbase", () => ({
  cleanupSession: vi.fn(() => {
    order.push("session");
  })
}));

const { default: signOut } = await import("./signOut");
const { loadAddressCache, saveAddressCache } = await import("./smartsync");

describe("signOut", () => {
  afterEach(() => {
    order.length = 0;
    vi.useRealTimers();
  });

  it("releases this device's notifications before clearing the session", async () => {
    turnOffPush.mockImplementation(async () => {
      order.push("push");
    });
    await signOut();
    expect(order).toEqual(["push", "session"]);
  });

  it("forgets this account's saved maps", async () => {
    turnOffPush.mockResolvedValue(undefined);
    localStorage.setItem("mm-my-links", "{}");
    localStorage.setItem("mm-publisher-account", "user-1");
    localStorage.setItem("mm-assignment-link-1", "{}");
    await saveAddressCache("map-1", {});
    await signOut();
    expect(localStorage.getItem("mm-my-links")).toBeNull();
    expect(localStorage.getItem("mm-publisher-account")).toBeNull();
    expect(localStorage.getItem("mm-assignment-link-1")).toBeNull();
    await vi.waitFor(async () =>
      expect(await loadAddressCache("map-1")).toBeNull()
    );
  });

  it("keeps the phone known, so a stranger's tries do not lock it out", async () => {
    turnOffPush.mockResolvedValue(undefined);
    localStorage.setItem("signInDevice", "mark");
    await signOut();
    expect(localStorage.getItem("signInDevice")).toBe("mark");
  });

  it("does not wait long on a backend that cannot be reached", async () => {
    vi.useFakeTimers();
    turnOffPush.mockReturnValue(new Promise(() => {}));

    const done = signOut();
    await vi.advanceTimersByTimeAsync(3000);
    await done;

    expect(order).toEqual(["session"]);
  });
});

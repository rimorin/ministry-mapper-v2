import { describe, expect, it, vi } from "vitest";

const { order } = vi.hoisted(() => ({ order: [] as string[] }));

vi.mock("./push", () => ({
  releasePush: vi.fn(async () => {
    order.push("push");
  })
}));
vi.mock("./pocketbase", () => ({
  cleanupSession: vi.fn(() => {
    order.push("session");
  })
}));

const { default: signOut } = await import("./signOut");

describe("signOut", () => {
  it("releases this device's notifications before clearing the session", async () => {
    await signOut();
    expect(order).toEqual(["push", "session"]);
  });
});

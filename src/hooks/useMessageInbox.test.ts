import { describe, it, expect, beforeEach, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";

const { mockCallFunction } = vi.hoisted(() => ({
  mockCallFunction: vi.fn()
}));

vi.mock("../utils/pocketbase", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../utils/pocketbase")>()),
  callFunction: mockCallFunction
}));

const { default: useMessageInbox } = await import("./useMessageInbox");

const thread = {
  map: "map1",
  map_name: "Blk 100A",
  territory: "T1",
  unread: 2,
  message: "Unit 05-12 is wrong",
  created_by: "Sam Lee",
  created: "2026-12-03 08:00:00.000Z"
};

describe("useMessageInbox", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockCallFunction.mockResolvedValue({ threads: [thread] });
  });

  it("loads the congregation's unread threads", async () => {
    const { result } = renderHook(() => useMessageInbox("cong1", true));

    await waitFor(() => expect(result.current.threads).toEqual([thread]));
    expect(mockCallFunction).toHaveBeenCalledWith("/messages/inbox", {
      method: "POST",
      body: { congregation: "cong1" },
      requestKey: "message-inbox"
    });
  });

  it("asks for nothing when it is off", () => {
    const { result } = renderHook(() => useMessageInbox("cong1", false));

    expect(result.current.threads).toEqual([]);
    expect(mockCallFunction).not.toHaveBeenCalled();
  });

  it("keeps the list it had when a refresh fails", async () => {
    const { result } = renderHook(() => useMessageInbox("cong1", true));
    await waitFor(() => expect(result.current.threads).toHaveLength(1));

    mockCallFunction.mockRejectedValueOnce(new Error("offline"));
    await result.current.refresh();

    expect(result.current.threads).toEqual([thread]);
  });
});

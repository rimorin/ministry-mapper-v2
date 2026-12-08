import { describe, it, expect, beforeEach, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { RecordModel } from "pocketbase";
import { toast } from "@/components/ui/toast-manager";

const { mockGetList, mockUpdate, realtime } = vi.hoisted(() => ({
  mockGetList: vi.fn(),
  mockUpdate: vi.fn(),
  realtime: {} as {
    onEvent?: (e: { action: string; record: RecordModel }) => void;
    onReconnect?: () => void;
    reconnectEnabled?: boolean;
  }
}));

vi.mock("./useRealtime", () => ({
  default: (_collection: string, onEvent: typeof realtime.onEvent) =>
    Object.assign(realtime, { onEvent })
}));

vi.mock("./useOnSSEReconnect", () => ({
  default: (onReconnect: () => void, reconnectEnabled: boolean) =>
    Object.assign(realtime, { onReconnect, reconnectEnabled })
}));

vi.mock("../utils/pocketbase", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../utils/pocketbase")>()),
  getList: mockGetList,
  updateDataById: mockUpdate
}));

const { default: useMapMessages } = await import("./useMapMessages");

const record = (id: string, map = "mapA") =>
  ({
    id,
    map,
    message: `Message ${id}`,
    created_by: "Sam Lee",
    read: false,
    pinned: false,
    created: "2026-12-03 08:00:00.000Z",
    type: "publisher"
  }) as unknown as RecordModel;

describe("useMapMessages", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    mockGetList.mockResolvedValue([record("m1")]);
  });

  it("shows a link's saved messages without signal", async () => {
    const first = renderHook(() => useMapMessages("mapA", false, "link1"));
    await waitFor(() => expect(first.result.current).toHaveLength(1));
    first.unmount();

    mockGetList.mockRejectedValueOnce(new Error("offline"));
    const { result } = renderHook(() => useMapMessages("mapA", false, "link1"));

    expect(result.current.map((msg) => msg.id)).toEqual(["m1"]);
    expect(result.current[0].created).toBeInstanceOf(Date);
    await waitFor(() => expect(mockGetList).toHaveBeenCalledTimes(2));
    expect(result.current.map((msg) => msg.id)).toEqual(["m1"]);
  });

  it("saves nothing for a map opened outside a link", async () => {
    const { result } = renderHook(() => useMapMessages("mapA", true));
    await waitFor(() => expect(result.current).toHaveLength(1));

    expect(localStorage.length).toBe(0);
  });

  it("shows nothing of the last map when the next one fails to load", async () => {
    const { result, rerender } = renderHook(
      ({ mapId }) => useMapMessages(mapId, false),
      { initialProps: { mapId: "mapA" } }
    );
    await waitFor(() => expect(result.current).toHaveLength(1));

    mockGetList.mockRejectedValueOnce(new Error("offline"));
    rerender({ mapId: "mapB" });
    await waitFor(() => expect(mockGetList).toHaveBeenCalledTimes(2));

    expect(result.current).toEqual([]);
  });

  it("cancels the last map's load when the next map loads", async () => {
    const { rerender } = renderHook(
      ({ mapId }) => useMapMessages(mapId, false),
      { initialProps: { mapId: "mapA" } }
    );
    await waitFor(() => expect(mockGetList).toHaveBeenCalledTimes(1));
    rerender({ mapId: "mapB" });
    await waitFor(() => expect(mockGetList).toHaveBeenCalledTimes(2));

    const keyOf = (call: number) => mockGetList.mock.calls[call][1].requestKey;
    expect(keyOf(1)).toBe(keyOf(0));
  });

  it("shows a message that arrives before the map's first load", async () => {
    mockGetList.mockRejectedValueOnce(new Error("offline"));
    const { result } = renderHook(() => useMapMessages("mapB", false));
    await waitFor(() => expect(mockGetList).toHaveBeenCalledTimes(1));

    act(() =>
      realtime.onEvent?.({ action: "create", record: record("m9", "mapB") })
    );

    expect(result.current.map((msg) => msg.id)).toEqual(["m9"]);
  });

  it("shows nothing once the link expires", async () => {
    const { result, rerender } = renderHook(
      ({ mapId }) => useMapMessages(mapId, false),
      { initialProps: { mapId: "mapA" } }
    );
    await waitFor(() => expect(result.current).toHaveLength(1));

    rerender({ mapId: "" });

    expect(result.current).toEqual([]);
    expect(realtime.reconnectEnabled).toBe(false);
  });

  it("adds a created message the first load already had only once", async () => {
    const { result } = renderHook(() => useMapMessages("mapA", false));
    await waitFor(() => expect(result.current).toHaveLength(1));

    act(() => realtime.onEvent?.({ action: "create", record: record("m1") }));
    act(() => realtime.onEvent?.({ action: "create", record: record("m2") }));

    expect(result.current.map((msg) => msg.id)).toEqual(["m1", "m2"]);
  });

  it("loads again when the tab comes back", async () => {
    renderHook(() => useMapMessages("mapA", false));
    await waitFor(() => expect(mockGetList).toHaveBeenCalledTimes(1));

    act(() => document.dispatchEvent(new Event("visibilitychange")));

    await waitFor(() => expect(mockGetList).toHaveBeenCalledTimes(2));
  });

  it("loads again when the live connection comes back", async () => {
    renderHook(() => useMapMessages("mapA", false));
    await waitFor(() => expect(mockGetList).toHaveBeenCalledTimes(1));

    act(() => realtime.onReconnect?.());

    await waitFor(() => expect(mockGetList).toHaveBeenCalledTimes(2));
  });

  it("marks messages read for an administrator without a toast on failure", async () => {
    const addToast = vi.spyOn(toast, "add");
    mockUpdate.mockRejectedValue(new Error("offline"));
    renderHook(() => useMapMessages("mapA", true));

    await waitFor(() =>
      expect(mockUpdate).toHaveBeenCalledWith(
        "messages",
        "m1",
        { read: true },
        { requestKey: "msg-read-m1" }
      )
    );
    await act(async () => {});
    expect(addToast).not.toHaveBeenCalled();
  });
});

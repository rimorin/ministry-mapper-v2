import { renderHook, act } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { useState } from "react";
import { RecordModel } from "pocketbase";
import useTerritoryManagement from "./useTerritoryManagement";
import * as pocketbase from "../utils/pocketbase";

vi.mock("../utils/pocketbase");
vi.mock("./useNotification", () => ({
  default: () => ({
    notifyError: vi.fn(),
    runAction: vi.fn().mockImplementation(
      async (
        fn: () => Promise<unknown>,
        options?: {
          setLoading?: (v: boolean) => void;
          onError?: (e: unknown) => void;
        }
      ) => {
        options?.setLoading?.(true);
        try {
          await fn();
        } catch (error) {
          options?.onError?.(error);
        } finally {
          options?.setLoading?.(false);
        }
      }
    )
  })
}));
vi.mock("./useLocalStorage", () => ({
  default: (key: string, defaultValue: string) => {
    return useState(defaultValue);
  }
}));

describe("useTerritoryManagement", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("initialization", () => {
    it("should initialize with default values", () => {
      const { result } = renderHook(() => useTerritoryManagement());

      expect(result.current.selectedTerritory).toEqual({
        id: "",
        code: undefined,
        name: undefined
      });
      expect(result.current.territories.size).toBe(0);
      expect(result.current.showTerritoryListing).toBe(false);
      expect(result.current.isProcessingTerritory).toBe(false);
      expect(result.current.congregationTerritoryList).toEqual([]);
    });
  });

  describe("toggleTerritoryListing", () => {
    it("should toggle the territory listing visibility", () => {
      const { result } = renderHook(() => useTerritoryManagement());

      expect(result.current.showTerritoryListing).toBe(false);

      act(() => {
        result.current.toggleTerritoryListing();
      });

      expect(result.current.showTerritoryListing).toBe(true);

      act(() => {
        result.current.toggleTerritoryListing();
      });

      expect(result.current.showTerritoryListing).toBe(false);
    });
  });

  describe("handleTerritorySelect", () => {
    it("should update selected territory and close listing", () => {
      const { result } = renderHook(() => useTerritoryManagement());

      act(() => {
        result.current.toggleTerritoryListing();
      });

      expect(result.current.showTerritoryListing).toBe(true);

      act(() => {
        result.current.handleTerritorySelect("territory123");
      });

      expect(result.current.selectedTerritory.id).toBe("territory123");
      expect(result.current.showTerritoryListing).toBe(false);
    });
  });

  describe("deleteTerritory", () => {
    it("should not delete if no territory is selected", async () => {
      const callFunctionSpy = vi.spyOn(pocketbase, "callFunction");
      const { result } = renderHook(() => useTerritoryManagement());

      await act(async () => {
        await result.current.deleteTerritory();
      });

      expect(callFunctionSpy).not.toHaveBeenCalled();
    });

    it("should call /territory/delete and clear selection on success", async () => {
      vi.spyOn(pocketbase, "callFunction").mockResolvedValue(undefined);

      const { result } = renderHook(() => useTerritoryManagement());

      act(() => {
        result.current.setSelectedTerritoryId("territory123");
      });

      await act(async () => {
        await result.current.deleteTerritory();
      });

      expect(pocketbase.callFunction).toHaveBeenCalledWith(
        "/territory/delete",
        {
          method: "POST",
          requestKey: "territory-delete-territory123",
          body: { territory: "territory123" }
        }
      );
      expect(result.current.selectedTerritory).toEqual({
        id: "",
        code: undefined,
        name: undefined
      });
    });
  });

  describe("resetTerritory", () => {
    it("should not reset if no territory code is set", async () => {
      const callFunctionSpy = vi.spyOn(pocketbase, "callFunction");
      const { result } = renderHook(() => useTerritoryManagement());

      await act(async () => {
        await result.current.resetTerritory();
      });

      expect(callFunctionSpy).not.toHaveBeenCalled();
    });

    it("should reset territory on success", async () => {
      const callFunctionSpy = vi
        .spyOn(pocketbase, "callFunction")
        .mockResolvedValue({});

      const { result } = renderHook(() => useTerritoryManagement());

      act(() => {
        result.current.setTerritories(
          new Map([
            [
              "territory123",
              {
                id: "territory123",
                code: "T-01",
                name: "Test Territory",
                aggregates: 0
              }
            ]
          ])
        );
        result.current.setSelectedTerritoryId("territory123");
      });

      await act(async () => {
        await result.current.resetTerritory();
      });

      expect(callFunctionSpy).toHaveBeenCalledWith("/territory/reset", {
        method: "POST",
        requestKey: "territory-reset-territory123",
        body: {
          territory: "territory123"
        }
      });
    });
  });

  describe("processCongregationTerritories", () => {
    it("should return empty map for null/undefined input", () => {
      const { result } = renderHook(() => useTerritoryManagement());

      const territoryMap = result.current.processCongregationTerritories(null);

      expect(territoryMap.size).toBe(0);
    });

    it("should process congregation territories correctly", () => {
      const { result } = renderHook(() => useTerritoryManagement());

      const mockTerritories = [
        {
          id: "territory1",
          code: "T-01",
          description: "Territory 1",
          progress: 50
        },
        {
          id: "territory2",
          code: "T-02",
          description: "Territory 2",
          progress: 75
        }
      ] as unknown as RecordModel[];

      const territoryMap =
        result.current.processCongregationTerritories(mockTerritories);

      expect(territoryMap.size).toBe(2);
      expect(territoryMap.get("territory1")).toEqual({
        id: "territory1",
        code: "T-01",
        name: "Territory 1",
        aggregates: 50
      });
      expect(territoryMap.get("territory2")).toEqual({
        id: "territory2",
        code: "T-02",
        name: "Territory 2",
        aggregates: 75
      });
    });
  });

  describe("clearTerritorySelection", () => {
    it("should clear selected territory", () => {
      const { result } = renderHook(() => useTerritoryManagement());

      act(() => {
        result.current.setSelectedTerritoryId("territory123");
      });

      expect(result.current.selectedTerritory.id).toBe("territory123");

      act(() => {
        result.current.clearTerritorySelection();
      });

      expect(result.current.selectedTerritory).toEqual({
        id: "",
        code: undefined,
        name: undefined
      });
    });
  });

  describe("updateTerritoryCode", () => {
    it("should update the code in the list and the selection", () => {
      const { result } = renderHook(() => useTerritoryManagement());

      const mockTerritories = new Map([
        [
          "territory1",
          {
            id: "territory1",
            code: "T-01",
            name: "Territory 1",
            aggregates: 50
          }
        ],
        [
          "territory2",
          {
            id: "territory2",
            code: "T-02",
            name: "Territory 2",
            aggregates: 75
          }
        ]
      ]);

      act(() => {
        result.current.setTerritories(mockTerritories);
        result.current.setSelectedTerritoryId("territory1");
      });

      act(() => {
        result.current.updateTerritoryCode("territory1", "T-01-NEW");
      });

      expect(result.current.selectedTerritory.code).toBe("T-01-NEW");
      expect(result.current.territories.get("territory1")?.code).toBe(
        "T-01-NEW"
      );
      expect(result.current.territories.get("territory2")?.code).toBe("T-02");
    });
  });

  describe("updateTerritoryName", () => {
    it("should update the name in the list and the selection", () => {
      const { result } = renderHook(() => useTerritoryManagement());

      const mockTerritories = new Map([
        [
          "territory1",
          {
            id: "territory1",
            code: "T-01",
            name: "Territory 1",
            aggregates: 50
          }
        ],
        [
          "territory2",
          {
            id: "territory2",
            code: "T-02",
            name: "Territory 2",
            aggregates: 75
          }
        ]
      ]);

      act(() => {
        result.current.setTerritories(mockTerritories);
        result.current.setSelectedTerritoryId("territory1");
      });

      act(() => {
        result.current.updateTerritoryName(
          "territory1",
          "Updated Territory Name"
        );
      });

      expect(result.current.selectedTerritory.name).toBe(
        "Updated Territory Name"
      );
      expect(result.current.territories.get("territory1")?.name).toBe(
        "Updated Territory Name"
      );
      expect(result.current.territories.get("territory2")?.name).toBe(
        "Territory 2"
      );
    });
  });

  describe("selected territory details", () => {
    const territory = {
      id: "territory1",
      code: "T-01",
      name: "Territory 1",
      aggregates: 50
    };

    it("follows a rename made elsewhere", () => {
      const { result } = renderHook(() => useTerritoryManagement());

      act(() => {
        result.current.setTerritories(new Map([["territory1", territory]]));
        result.current.setSelectedTerritoryId("territory1");
      });
      act(() => {
        result.current.setTerritories(
          new Map([["territory1", { ...territory, name: "Renamed" }]])
        );
      });

      expect(result.current.selectedTerritory.name).toBe("Renamed");
    });

    it("keeps both a code and a name changed together", () => {
      const { result } = renderHook(() => useTerritoryManagement());

      act(() => {
        result.current.setTerritories(new Map([["territory1", territory]]));
        result.current.setSelectedTerritoryId("territory1");
      });
      act(() => {
        result.current.updateTerritoryCode("territory1", "T-99");
        result.current.updateTerritoryName("territory1", "New name");
      });

      expect(result.current.selectedTerritory).toEqual({
        id: "territory1",
        code: "T-99",
        name: "New name"
      });
    });
  });

  describe("congregationTerritoryList", () => {
    it("should return array of territory values", () => {
      const { result } = renderHook(() => useTerritoryManagement());

      const mockTerritories = new Map([
        [
          "territory1",
          {
            id: "territory1",
            code: "T-01",
            name: "Territory 1",
            aggregates: 50
          }
        ],
        [
          "territory2",
          {
            id: "territory2",
            code: "T-02",
            name: "Territory 2",
            aggregates: 75
          }
        ]
      ]);

      act(() => {
        result.current.setTerritories(mockTerritories);
      });

      expect(result.current.congregationTerritoryList).toHaveLength(2);
      expect(result.current.congregationTerritoryList).toContainEqual({
        id: "territory1",
        code: "T-01",
        name: "Territory 1",
        aggregates: 50
      });
    });
  });
});

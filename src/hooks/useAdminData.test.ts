/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";

// Mock dependencies
vi.mock("./useNotification", () => ({
  default: () => ({
    notifyError: vi.fn(),
    notifyWarning: vi.fn()
  })
}));

vi.mock("../utils/pocketbase", () => ({
  getList: vi.fn(() => Promise.resolve([])),
  getPaginatedList: vi.fn(() => Promise.resolve({ items: [] })),
  getUser: vi.fn(() => "Test User"),
  isAbortError: vi.fn(
    (error: unknown) => (error as { isAbort?: boolean })?.isAbort === true
  ),
  ignoreAbort:
    <TArgs extends unknown[]>(fn: (...args: TArgs) => Promise<unknown>) =>
    async (...args: TArgs): Promise<void> => {
      try {
        await fn(...args);
      } catch (err) {
        if (!((err as { isAbort?: boolean })?.isAbort === true)) throw err;
      }
    }
}));

const mockProcessCongregationTerritories = vi.fn(() => new Map());
const mockSetUserCongregationAccesses = vi.fn();
const mockSetMemberships = vi.fn();
const mockSetCongregationCode = vi.fn();
const mockSetCongregationCodeCache = vi.fn();
const mockSetCongregationName = vi.fn();
const mockSetDefaultExpiryHours = vi.fn();
const mockSetPolicy = vi.fn();
const mockSetTerritories = vi.fn();
const mockSetSelectedTerritoryId = vi.fn();
const mockSetTerritoryCodeCache = vi.fn();
const mockSetUserAccessLevel = vi.fn();
const mockSetAccount = vi.fn();
const mockNotifyError = vi.fn();
const mockNotifyWarning = vi.fn();
const mockT = vi.fn((key: string, defaultValue: string) => defaultValue) as any;

// Import after mocks
const { default: useAdminData } = await import("./useAdminData");
const { getList, getPaginatedList } = await import("../utils/pocketbase");

describe("useAdminData", () => {
  const defaultProps = {
    userId: "user-123",
    congregationCodeCache: "",
    congregationAccessRef: { current: {} } as React.RefObject<
      Record<string, string>
    >,
    setUserCongregationAccesses: mockSetUserCongregationAccesses,
    setMemberships: mockSetMemberships,
    setCongregationCode: mockSetCongregationCode,
    setCongregationCodeCache: mockSetCongregationCodeCache,
    setCongregationName: mockSetCongregationName,
    setDefaultExpiryHours: mockSetDefaultExpiryHours,
    setPolicy: mockSetPolicy,
    setTerritories: mockSetTerritories,
    setSelectedTerritoryId: mockSetSelectedTerritoryId,
    setTerritoryCodeCache: mockSetTerritoryCodeCache,
    setUserAccessLevel: mockSetUserAccessLevel,
    setAccount: mockSetAccount,
    notifyError: mockNotifyError,
    notifyWarning: mockNotifyWarning,
    processCongregationTerritories: mockProcessCongregationTerritories,
    territoryCodeCache: "",
    userEmail: "test@example.com",
    t: mockT
  };

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  describe("initialization", () => {
    it("should initialize with default loading state", () => {
      const { result } = renderHook(() => useAdminData(defaultProps));

      expect(result.current.isLoading).toBe(true);
      expect(result.current.hasAnyMaps).toBe(false);
    });

    it("should expose all required methods", () => {
      const { result } = renderHook(() => useAdminData(defaultProps));

      expect(typeof result.current.fetchData).toBe("function");
      expect(typeof result.current.fetchCongregationData).toBe("function");
      expect(typeof result.current.loadAllCongregationData).toBe("function");
      expect(typeof result.current.checkForMaps).toBe("function");
      expect(typeof result.current.setIsLoading).toBe("function");
    });
  });

  describe("fetchData", () => {
    it("should fetch user roles and set congregation accesses", async () => {
      const mockRoles = [
        {
          id: "role-1",
          collectionId: "roles",
          collectionName: "roles",
          role: "administrator",
          expand: {
            congregation: {
              id: "cong-1",
              name: "Test Congregation"
            }
          }
        }
      ] as any;

      vi.mocked(getList).mockResolvedValueOnce(mockRoles);

      const { result } = renderHook(() => useAdminData(defaultProps));

      await result.current.fetchData();

      await waitFor(() => {
        expect(mockSetUserCongregationAccesses).toHaveBeenCalledWith([
          {
            code: "cong-1",
            access: "administrator",
            name: "Test Congregation"
          }
        ]);
      });
    });

    it("should set unauthorised when no roles found", async () => {
      vi.mocked(getList).mockResolvedValueOnce([]);

      const { result } = renderHook(() => useAdminData(defaultProps));

      await result.current.fetchData();

      await waitFor(() => {
        expect(mockSetAccount).toHaveBeenCalledWith("unauthorised");
        expect(mockNotifyError).toHaveBeenCalledWith(
          expect.stringContaining("Unauthorised"),
          true
        );
      });
    });

    it("should hand an account with only publisher roles to the publisher view", async () => {
      vi.mocked(getList).mockResolvedValueOnce([
        { id: "role-1", role: "publisher", expand: { congregation: {} } }
      ] as any);

      const { result } = renderHook(() => useAdminData(defaultProps));

      await result.current.fetchData();

      await waitFor(() => {
        expect(mockSetAccount).toHaveBeenCalledWith("publisher");
      });
      expect(mockSetAccount).not.toHaveBeenCalledWith("unauthorised");
      expect(mockSetUserCongregationAccesses).not.toHaveBeenCalled();
      await waitFor(() => expect(result.current.isLoading).toBe(false));
    });

    it("should leave publisher roles out of a staff member's congregations", async () => {
      vi.mocked(getList).mockResolvedValueOnce([
        {
          id: "role-1",
          role: "conductor",
          expand: { congregation: { id: "cong-1", name: "Staff Congregation" } }
        },
        { id: "role-2", role: "publisher", expand: { congregation: {} } }
      ] as any);

      const { result } = renderHook(() => useAdminData(defaultProps));

      await result.current.fetchData();

      await waitFor(() => {
        expect(mockSetUserCongregationAccesses).toHaveBeenCalledWith([
          { code: "cong-1", access: "conductor", name: "Staff Congregation" }
        ]);
      });
      // Cleared, so an account promoted while signed in leaves the publisher page.
      expect(mockSetAccount).toHaveBeenLastCalledWith("staff");
    });

    it("should pass on every role, publisher included, for flag targeting", async () => {
      vi.mocked(getList).mockResolvedValueOnce([
        {
          id: "role-1",
          role: "conductor",
          congregation: "cong-1",
          expand: { congregation: { id: "cong-1", name: "North" } }
        },
        // The backend blanks a congregation a publisher may not read.
        {
          id: "role-2",
          role: "publisher",
          congregation: "cong-2",
          expand: { congregation: {} }
        }
      ] as any);

      const { result } = renderHook(() => useAdminData(defaultProps));

      await result.current.fetchData();

      expect(mockSetMemberships).toHaveBeenCalledWith([
        { code: "cong-1", access: "conductor", name: "North" },
        { code: "cong-2", access: "publisher", name: "" }
      ]);
    });

    it("should reset isLoading to false when getList throws a network error", async () => {
      vi.mocked(getList).mockRejectedValueOnce(new Error("Network error"));

      const { result } = renderHook(() => useAdminData(defaultProps));

      expect(result.current.isLoading).toBe(true);

      await expect(result.current.fetchData()).rejects.toThrow("Network error");

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });
      // An unknown account falls back to the shell; a known one stays put.
      const settle = mockSetAccount.mock.calls.at(-1)?.[0];
      expect(settle("loading")).toBe("staff");
      expect(settle("publisher")).toBe("publisher");
    });

    it("should open a publisher's links without signal", async () => {
      vi.mocked(getList).mockResolvedValueOnce([
        { id: "role-1", role: "publisher", expand: { congregation: {} } }
      ] as any);
      const { result } = renderHook(() => useAdminData(defaultProps));
      await result.current.fetchData();

      vi.mocked(getList).mockRejectedValueOnce(new Error("Network error"));
      await expect(result.current.fetchData()).rejects.toThrow();

      const settle = mockSetAccount.mock.calls.at(-1)?.[0];
      expect(settle("loading")).toBe("publisher");
    });

    it("should forget the publisher once the account holds a staff role", async () => {
      localStorage.setItem("mm-publisher-account", "user-123");
      vi.mocked(getList).mockResolvedValueOnce([
        { id: "role-1", role: "administrator", expand: { congregation: {} } }
      ] as any);
      const { result } = renderHook(() => useAdminData(defaultProps));
      await result.current.fetchData().catch(() => {});

      expect(localStorage.getItem("mm-publisher-account")).toBeNull();
    });

    it("should keep isLoading true when getList is aborted (prevents flash of GettingStarted)", async () => {
      const abortError = { isAbort: true, message: "Aborted" };
      vi.mocked(getList).mockRejectedValueOnce(abortError);

      const { result } = renderHook(() => useAdminData(defaultProps));

      expect(result.current.isLoading).toBe(true);

      // ignoreAbort swallows the rethrown abort so fetchData itself doesn't reject
      await result.current.fetchData();

      // isLoading must stay true — replacement fetch is in flight
      expect(result.current.isLoading).toBe(true);
    });

    it("should use cached congregation code if valid", async () => {
      const mockRoles = [
        {
          id: "role-1",
          collectionId: "roles",
          collectionName: "roles",
          role: "administrator",
          expand: {
            congregation: {
              id: "cong-cached",
              name: "Cached Congregation"
            }
          }
        }
      ] as any;

      vi.mocked(getList).mockResolvedValueOnce(mockRoles);

      const propsWithCache = {
        ...defaultProps,
        congregationCodeCache: "cong-cached"
      };

      const { result } = renderHook(() => useAdminData(propsWithCache));

      await result.current.fetchData();

      await waitFor(() => {
        expect(mockSetCongregationCode).toHaveBeenCalledWith("cong-cached");
      });
    });
  });

  describe("fetchCongregationData", () => {
    it("should fetch congregation details and territories", async () => {
      const mockOptions = [
        {
          id: "opt-1",
          collectionId: "options",
          collectionName: "options",
          code: "NH",
          description: "Not Home",
          is_countable: true,
          is_default: false,
          sequence: 1
        }
      ] as any;

      const mockTerritories = [
        {
          id: "terr-1",
          collectionId: "territories",
          collectionName: "territories",
          code: "T1",
          description: "Territory 1",
          progress: { display: "50%", value: 50 }
        }
      ] as any;

      const mockRoles = [
        {
          id: "role-1",
          collectionId: "roles",
          collectionName: "roles",
          role: "administrator",
          expand: {
            congregation: {
              id: "cong-1",
              name: "Test Congregation",
              expiry_hours: 48,
              max_tries: 3,
              origin: { lat: 0, lng: 0 },
              expand: {
                options_via_congregation: mockOptions,
                territories_via_congregation: mockTerritories
              }
            }
          }
        }
      ] as any;

      vi.mocked(getList).mockResolvedValueOnce(mockRoles);

      const territoryMap = new Map([
        [
          "terr-1",
          {
            id: "terr-1",
            code: "T1",
            name: "Territory 1",
            aggregates: {} as any
          }
        ]
      ]);
      mockProcessCongregationTerritories.mockReturnValue(territoryMap);

      const { result } = renderHook(() => useAdminData(defaultProps));

      await act(async () => {
        await result.current.fetchData();
      });
      const territories = await result.current.fetchCongregationData("cong-1");

      await waitFor(() => {
        expect(mockSetCongregationName).toHaveBeenCalledWith(
          "Test Congregation"
        );
        expect(mockSetDefaultExpiryHours).toHaveBeenCalledWith(48);
        expect(mockSetPolicy).toHaveBeenCalled();
        expect(mockSetTerritories).toHaveBeenCalledWith(territoryMap);
        expect(territories).toBe(territoryMap);
      });
    });

    it("should notify when congregation not found", async () => {
      const { result } = renderHook(() => useAdminData(defaultProps));

      await result.current.fetchCongregationData("invalid-cong");

      await waitFor(() => {
        expect(mockNotifyWarning).toHaveBeenCalledWith(
          expect.stringContaining("not found")
        );
      });
    });
  });

  describe("checkForMaps", () => {
    it("should set hasAnyMaps to false when no congregation id", async () => {
      const { result } = renderHook(() => useAdminData(defaultProps));

      await result.current.checkForMaps("");

      await waitFor(() => {
        expect(result.current.hasAnyMaps).toBe(false);
      });
    });

    it("should check for maps by congregation id", async () => {
      vi.mocked(getPaginatedList).mockResolvedValueOnce({
        items: [{ id: "map-1" }]
      } as any);

      const { result } = renderHook(() => useAdminData(defaultProps));

      await result.current.checkForMaps("cong-1");

      await waitFor(() => {
        expect(result.current.hasAnyMaps).toBe(true);
        expect(getPaginatedList).toHaveBeenCalledWith(
          "maps",
          1,
          1,
          expect.objectContaining({
            filter: `congregation="cong-1"`,
            fields: "id"
          })
        );
      });
    });

    it("should handle errors gracefully", async () => {
      vi.mocked(getPaginatedList).mockRejectedValueOnce(
        new Error("Network error")
      );

      const { result } = renderHook(() => useAdminData(defaultProps));

      await result.current.checkForMaps("cong-1");

      await waitFor(() => {
        expect(result.current.hasAnyMaps).toBe(false);
      });
    });

    it("should rethrow abort errors so loadAllCongregationData keeps isLoading true", async () => {
      const abortError = { isAbort: true, message: "Aborted" };
      vi.mocked(getPaginatedList).mockRejectedValueOnce(abortError);

      const { result } = renderHook(() => useAdminData(defaultProps));

      await expect(result.current.checkForMaps("cong-1")).rejects.toEqual(
        abortError
      );
    });
  });

  describe("loadAllCongregationData", () => {
    it("should load congregation data and check for maps", async () => {
      const mockRoles = [
        {
          id: "role-1",
          collectionId: "roles",
          collectionName: "roles",
          role: "administrator",
          expand: {
            congregation: {
              id: "cong-1",
              name: "Test Congregation",
              expiry_hours: 24,
              max_tries: 3,
              origin: { lat: 0, lng: 0 },
              expand: {
                options_via_congregation: [],
                territories_via_congregation: []
              }
            }
          }
        }
      ] as any;

      const territoryMap = new Map([
        [
          "terr-1",
          {
            id: "terr-1",
            code: "T1",
            name: "Territory 1",
            aggregates: {} as any
          }
        ]
      ]);

      vi.mocked(getList).mockResolvedValueOnce(mockRoles);

      mockProcessCongregationTerritories.mockReturnValueOnce(territoryMap);

      const propsWithAccess = {
        ...defaultProps,
        congregationAccessRef: {
          current: { "cong-1": "administrator" }
        } as React.RefObject<Record<string, string>>
      };

      const { result } = renderHook(() => useAdminData(propsWithAccess));

      await act(async () => {
        await result.current.fetchData();
      });
      await result.current.loadAllCongregationData("cong-1");

      await waitFor(() => {
        expect(mockSetUserAccessLevel).toHaveBeenCalledWith("administrator");
        expect(result.current.isLoading).toBe(false);
      });
    });

    it("should set loading state correctly during process", async () => {
      const { result } = renderHook(() => useAdminData(defaultProps));

      await act(async () => {
        await result.current.loadAllCongregationData("cong-1");
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });
    });

    it("should reset isLoading to false even when checkForMaps throws", async () => {
      vi.mocked(getPaginatedList).mockRejectedValueOnce(
        new Error("Server error")
      );

      const { result } = renderHook(() => useAdminData(defaultProps));

      act(() => {
        result.current.setIsLoading(true);
      });

      await act(async () => {
        await result.current.loadAllCongregationData("cong-1");
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });
    });

    it("should keep isLoading true when checkForMaps is aborted (prevents GettingStarted flash)", async () => {
      const abortError = { isAbort: true, message: "Aborted" };
      vi.mocked(getPaginatedList).mockRejectedValueOnce(abortError);

      const { result } = renderHook(() => useAdminData(defaultProps));

      await act(async () => {
        await result.current.loadAllCongregationData("cong-1");
      });

      // isLoading must stay true — replacement fetch is in flight
      expect(result.current.isLoading).toBe(true);
    });
  });

  describe("setIsLoading", () => {
    it("should update loading state", () => {
      const { result } = renderHook(() => useAdminData(defaultProps));

      expect(result.current.isLoading).toBe(true);

      act(() => {
        result.current.setIsLoading(false);
      });

      expect(result.current.isLoading).toBe(false);
    });
  });
});

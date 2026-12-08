import { useState, useRef } from "react";
import { TFunction } from "i18next";
import { RecordModel } from "pocketbase";
import {
  getList,
  getPaginatedList,
  getUser,
  ignoreAbort,
  isAbortError
} from "../utils/pocketbase";
import {
  DEFAULT_CONGREGATION_MAX_TRIES,
  DEFAULT_SELF_DESTRUCT_HOURS,
  PB_FIELDS,
  DEFAULT_MAP_DIRECTION_CONGREGATION_LOCATION,
  PUBLISHER_ACCOUNT_KEY,
  STAFF_ROLES
} from "../utils/constants";
import { Policy } from "../utils/policies";
import { safeStorage } from "../utils/safeStorage";
import { territoryDetails } from "../utils/interface";
import { sortByCode, sortBySequence } from "../utils/helpers/sorthelpers";

// Unknown until the roles load, so nothing renders as staff by default.
export type AccountKind = "loading" | "staff" | "publisher" | "unauthorised";

interface UseAdminDataProps {
  userId: string;
  congregationCodeCache: string;
  congregationAccessRef: React.RefObject<Record<string, string>>;
  setUserCongregationAccesses: (
    accesses: Array<{ code: string; access: string; name: string }>
  ) => void;
  // Every role the account holds, publisher included.
  setMemberships: (
    memberships: Array<{ code: string; access: string; name: string }>
  ) => void;
  setCongregationCode: (code: string) => void;
  setCongregationCodeCache: (code: string) => void;
  setCongregationName: (name: string) => void;
  setDefaultExpiryHours: (hours: number) => void;
  setPolicy: (policy: Policy) => void;
  setTerritories: (territories: Map<string, territoryDetails>) => void;
  setSelectedTerritory: React.Dispatch<
    React.SetStateAction<{
      id: string;
      code: string | undefined;
      name: string | undefined;
    }>
  >;
  setTerritoryCodeCache: (code: string) => void;
  setUserAccessLevel: (level: string) => void;
  setAccount: React.Dispatch<React.SetStateAction<AccountKind>>;
  notifyError: (message: string, silent?: boolean) => void;
  notifyWarning: (message: string) => void;
  processCongregationTerritories: (
    territories: RecordModel[] | null | undefined
  ) => Map<string, territoryDetails>;
  territoryCodeCache: string;
  userEmail: string;
  t: TFunction<"translation", undefined>;
}

export default function useAdminData({
  userId,
  congregationCodeCache,
  congregationAccessRef,
  setUserCongregationAccesses,
  setMemberships,
  setCongregationCode,
  setCongregationCodeCache,
  setCongregationName,
  setDefaultExpiryHours,
  setPolicy,
  setTerritories,
  setSelectedTerritory,
  setTerritoryCodeCache,
  setUserAccessLevel,
  setAccount,
  notifyError,
  notifyWarning,
  processCongregationTerritories,
  territoryCodeCache,
  userEmail,
  t
}: UseAdminDataProps) {
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [hasAnyMaps, setHasAnyMaps] = useState<boolean>(false);
  const congregationDetailsRef = useRef<Record<string, RecordModel>>({});
  const congregationOptionsRef = useRef<Record<string, RecordModel[]>>({});
  const congregationTerritoriesRef = useRef<Record<string, RecordModel[]>>({});
  const fetchData = ignoreAbort(async () => {
    let userRoles;
    try {
      userRoles = await getList("roles", {
        filter: `user="${userId}"`,
        expand:
          "congregation, congregation.options_via_congregation, congregation.territories_via_congregation",
        fields: PB_FIELDS.ROLES,
        requestKey: `user-roles-${userId}`
      });
    } catch (err) {
      // Don't clear loading on abort — a replacement fetch is already in flight
      if (!isAbortError(err)) {
        setIsLoading(false);
        // A first load that fails falls back to the shell, or to the links
        // for a publisher.
        const fallback =
          safeStorage.get(PUBLISHER_ACCOUNT_KEY) === userId
            ? "publisher"
            : "staff";
        setAccount((current) => (current === "loading" ? fallback : current));
      }
      throw err;
    }
    setMemberships(
      userRoles.flatMap((record) => {
        const cong = record.expand?.congregation;
        return cong
          ? [{ code: cong.id, access: record.role, name: cong.name }]
          : [];
      })
    );
    // A publisher's role opens no congregation, so only staff roles reach the
    // shell; an account with nothing else gets the links given to it instead.
    const staffRoles = userRoles.filter((record) =>
      STAFF_ROLES.includes(record.role)
    );
    if (staffRoles.length === 0) {
      setIsLoading(false);
      if (userRoles.length > 0) {
        safeStorage.set(PUBLISHER_ACCOUNT_KEY, userId);
        setAccount("publisher");
        return;
      }
      safeStorage.remove(PUBLISHER_ACCOUNT_KEY);
      setAccount("unauthorised");
      notifyError(`Unauthorised access by ${userEmail}`, true);
      return;
    }
    // A later load may find the account promoted out of the publisher page.
    safeStorage.remove(PUBLISHER_ACCOUNT_KEY);
    setAccount("staff");
    const congregationAccesses: Array<{
      code: string;
      access: string;
      name: string;
    }> = [];

    staffRoles.forEach((record) => {
      const cong = record.expand?.congregation;
      if (!cong) return;
      congregationAccesses.push({
        code: cong.id,
        access: record.role,
        name: cong.name
      });
      congregationAccessRef.current[cong.id] = record.role;
      congregationDetailsRef.current[cong.id] = cong;
      congregationOptionsRef.current[cong.id] = sortBySequence(
        (cong.expand?.options_via_congregation as RecordModel[] | undefined) ??
          []
      );
      congregationTerritoriesRef.current[cong.id] = sortByCode(
        (cong.expand?.territories_via_congregation as
          | RecordModel[]
          | undefined) ?? []
      );
    });
    setUserCongregationAccesses(congregationAccesses);
    const isCongregationCodeCacheValid = congregationAccesses.some(
      (access) => access.code === congregationCodeCache
    );

    const initialSelectedCode = isCongregationCodeCacheValid
      ? congregationCodeCache
      : congregationAccesses?.[0]?.code;

    if (!isCongregationCodeCacheValid) {
      setCongregationCodeCache("");
    }
    setCongregationCode(initialSelectedCode);
    if (initialSelectedCode) {
      await loadAllCongregationData(initialSelectedCode);
    } else {
      setIsLoading(false);
    }
  });

  const fetchCongregationData = async (id: string) => {
    const congOptions = congregationOptionsRef.current[id] ?? [];
    const territoryRecords = congregationTerritoriesRef.current[id] ?? [];

    const congDetails = congregationDetailsRef.current[id];

    if (!congDetails) {
      notifyWarning(t("congregation.notFound", "Congregation not found."));
      return;
    }

    setCongregationName(congDetails.name);
    document.title = congDetails.name;
    setDefaultExpiryHours(
      congDetails.expiry_hours || DEFAULT_SELF_DESTRUCT_HOURS
    );
    setPolicy(
      new Policy(
        getUser("name") as string,
        congOptions.map((option) => {
          return {
            id: option.id,
            code: option.code,
            description: option.description,
            isCountable: option.is_countable,
            isDefault: option.is_default,
            sequence: option.sequence
          };
        }),
        congDetails.max_tries || DEFAULT_CONGREGATION_MAX_TRIES,
        congDetails.origin || DEFAULT_MAP_DIRECTION_CONGREGATION_LOCATION,
        congregationAccessRef.current[id],
        congDetails.expiry_hours || DEFAULT_SELF_DESTRUCT_HOURS,
        congDetails.id
      )
    );

    const territoryMap = processCongregationTerritories(territoryRecords);
    setTerritories(territoryMap);

    if (territoryCodeCache && territoryMap.has(territoryCodeCache)) {
      setSelectedTerritory((prev) => ({
        ...prev,
        id: territoryCodeCache
      }));
    } else {
      setTerritoryCodeCache("");
    }

    return territoryMap;
  };

  const checkForMaps = async (congregationId: string) => {
    if (!congregationId) {
      setHasAnyMaps(false);
      return;
    }
    try {
      const maps = await getPaginatedList("maps", 1, 1, {
        filter: `congregation="${congregationId}"`,
        requestKey: "admin-checkForMaps",
        fields: "id"
      });
      setHasAnyMaps(maps.items.length > 0);
    } catch (error: unknown) {
      if (isAbortError(error)) throw error; // propagate aborts to loadAllCongregationData
      setHasAnyMaps(false);
    }
  };

  const loadAllCongregationData = async (congregationCode: string | null) => {
    if (!congregationCode) return;
    setIsLoading(true);
    setUserAccessLevel(congregationAccessRef.current[congregationCode]);

    try {
      await Promise.all([
        fetchCongregationData(congregationCode),
        checkForMaps(congregationCode)
      ]);
      setIsLoading(false);
    } catch (error) {
      if (!isAbortError(error)) {
        setIsLoading(false);
        throw error;
      }
      // Abort: a replacement fetch is already in flight — keep isLoading=true
    }
  };

  return {
    fetchData,
    fetchCongregationData,
    loadAllCongregationData,
    checkForMaps,
    isLoading,
    setIsLoading,
    hasAnyMaps,
    setHasAnyMaps
  };
}

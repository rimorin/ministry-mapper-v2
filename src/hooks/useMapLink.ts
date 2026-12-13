import { useState, useEffect, useRef } from "react";
import { ClientResponseError } from "pocketbase";
import { useTranslation } from "react-i18next";
import { callFunction, isUnauthorizedError } from "../utils/pocketbase";
import { resolveLocalized } from "../utils/resolveLocalized";
import {
  addressDetails,
  latlongInterface,
  LinkMapResponse,
  mapAddressResponse
} from "../utils/interface";
import { Policy } from "../utils/policies";
import {
  TERRITORY_TYPES,
  DEFAULT_COORDINATES,
  USER_ACCESS_LEVELS
} from "../utils/constants";
import useNotification from "./useNotification";
import {
  loadAssignmentCache,
  saveAssignmentCache,
  deleteAssignmentCache
} from "../utils/smartsync";

type CachedLinkMap = Omit<LinkMapResponse, "addresses">;

// Why a link stopped working: its time ran out, the conductor took it back,
// or the server refused it without saying which.
export type LinkEnd = "expired" | "taken-back" | "accounts-only" | "unknown";

// Why the backend refused a link: a link kept to its accounts says so to
// anyone else, any other refusal is a 401. Another 403, such as a proxy's,
// leaves the saved copy standing.
const refusalOf = (error: unknown): LinkEnd | null => {
  if (isUnauthorizedError(error)) return "unknown";
  if (
    error instanceof ClientResponseError &&
    error.status === 403 &&
    error.response?.error === "Accounts only"
  ) {
    return "accounts-only";
  }
  return null;
};

// With a saved copy to fall back on, weak signal gives way to it after this
// long instead of leaving the page loading. The same limit useNetworkStatus
// puts on its check.
const SAVED_COPY_WAIT_MS = 5_000;

export default function useMapLink() {
  const { i18n } = useTranslation();
  const { notifyError } = useNotification();
  const [linkEnd, setLinkEnd] = useState<LinkEnd | null>(null);
  const [tokenEndTime, setTokenEndTime] = useState(0);
  const endTimeRef = useRef(0);
  const [isLoading, setIsLoading] = useState(true);
  const [coordinates, setCoordinates] = useState<latlongInterface>(
    DEFAULT_COORDINATES.Singapore
  );
  const [policy, setPolicy] = useState<Policy>(new Policy());
  const [mapDetails, setMapDetails] = useState<addressDetails>();
  const [territoryId, setTerritoryId] = useState("");
  const linkIdRef = useRef<string | undefined>(undefined);

  // A link past its time ended because of it, whatever reported the end: the
  // cleanup job deletes expired links, and a phone left asleep hears of that
  // after the time is up.
  const markLinkExpired = (reason: LinkEnd = "unknown") => {
    if (linkIdRef.current) deleteAssignmentCache(linkIdRef.current);
    const timeUp = endTimeRef.current > 0 && Date.now() >= endTimeRef.current;
    setLinkEnd(timeUp ? "expired" : reason);
  };

  useEffect(() => {
    const onAuthExpired = () => markLinkExpired();
    window.addEventListener("mm-auth-expired", onAuthExpired);
    return () => window.removeEventListener("mm-auth-expired", onAuthExpired);
  }, []);

  const retrieveLinkData = async (
    id: string,
    preloadedRecord?: CachedLinkMap
  ): Promise<
    { details: addressDetails; addresses: mapAddressResponse[] } | undefined
  > => {
    const response: CachedLinkMap & { addresses?: mapAddressResponse[] } =
      preloadedRecord ??
      ((await callFunction("/link/map", {
        method: "POST",
        requestKey: null
      })) as LinkMapResponse);

    // A link left for another while this one loaded.
    if (linkIdRef.current !== id) return undefined;
    // Guard against stale cache written in a previous format
    if (!response?.map?.id) return undefined;

    const expiryTimestamp = new Date(response.expiry_date).getTime();
    endTimeRef.current = expiryTimestamp;
    setTokenEndTime(expiryTimestamp);
    const isExpired = new Date().getTime() > expiryTimestamp;
    setLinkEnd(isExpired ? "expired" : null);
    if (isExpired) return undefined;

    const { map: mapData, congregation } = response;

    setCoordinates(
      (mapData.coordinates as latlongInterface) || DEFAULT_COORDINATES.Singapore
    );
    setPolicy(
      new Policy(
        response.publisher,
        congregation.options.map((option) => ({
          id: option.id,
          code: option.code,
          description: option.description,
          isCountable: option.is_countable,
          isDefault: option.is_default,
          sequence: option.sequence
        })),
        congregation.max_tries,
        congregation.origin,
        USER_ACCESS_LEVELS.PUBLISHER.CODE,
        congregation.expiry_hours,
        congregation.id
      )
    );

    const details = {
      id: mapData.id,
      type: mapData.type || TERRITORY_TYPES.MULTIPLE_STORIES,
      aggregates: {
        display: mapData.progress + "%",
        value: mapData.progress,
        notDone: mapData.aggregates?.notDone ?? 0,
        notHome: mapData.aggregates?.notHome ?? 0
      },
      name: resolveLocalized(mapData.description, i18n.language),
      coordinates: mapData.coordinates
    } as addressDetails;

    setMapDetails(details);
    setTerritoryId(mapData.territory || "");

    if (!preloadedRecord) {
      const { addresses, ...toCache } = response as LinkMapResponse;
      saveAssignmentCache(id, toCache);
    }

    return { details, addresses: response.addresses ?? [] };
  };

  // The live link's addresses go to onAddresses, after the saved copy when
  // that showed first.
  const getMapData = async (
    linkId: string | undefined,
    onAddresses?: (addresses: mapAddressResponse[]) => void
  ): Promise<{ mapId: string } | undefined> => {
    if (!linkId) return;
    linkIdRef.current = linkId;
    endTimeRef.current = 0;
    const cached = loadAssignmentCache<CachedLinkMap>(linkId);
    // Only a saved copy that can show stands in for a slow live link.
    const standIn =
      cached?.map?.id && Date.parse(cached.expiry_date) > Date.now()
        ? cached
        : null;
    const showSavedCopy = async (saved: CachedLinkMap) => {
      const result = await retrieveLinkData(linkId, saved);
      return result && { mapId: result.details.id };
    };
    const live = retrieveLinkData(linkId);
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const result = await (standIn
        ? Promise.race([
            live,
            new Promise<"saved">((resolve) => {
              timer = setTimeout(() => resolve("saved"), SAVED_COPY_WAIT_MS);
            })
          ])
        : live);
      if (result === "saved") {
        // Not cancelled: the live link replaces the saved copy when it comes.
        live.then(
          (late) => late && onAddresses?.(late.addresses),
          (error) => {
            const refusal = refusalOf(error);
            if (linkIdRef.current === linkId && refusal)
              markLinkExpired(refusal);
          }
        );
        return await showSavedCopy(standIn!);
      }
      if (!result) return;
      onAddresses?.(result.addresses);
      return { mapId: result.details.id };
    } catch (error) {
      if (linkIdRef.current !== linkId) return;
      const refusal = refusalOf(error);
      if (refusal) {
        markLinkExpired(refusal);
        return;
      }
      if (cached) return await showSavedCopy(cached);
      notifyError(error, true);
    } finally {
      clearTimeout(timer);
      setIsLoading(false);
    }
  };

  return {
    isLinkExpired: linkEnd !== null,
    linkEnd,
    tokenEndTime,
    isLoading,
    coordinates,
    policy,
    mapDetails,
    setMapDetails,
    territoryId,
    getMapData,
    markLinkExpired
  };
}

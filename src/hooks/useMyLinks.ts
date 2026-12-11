import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useLocation } from "wouter";
import { callFunction, getUser, isAbortError } from "../utils/pocketbase";
import { MY_LINKS_KEY, PB_FIELDS } from "../utils/constants";
import { resolveLocalized } from "../utils/resolveLocalized";
import { safeStorage } from "../utils/safeStorage";
import useNotification from "./useNotification";
import useOnTabFocus from "./useOnTabFocus";
import useRealtimeSubscription from "./useRealtime";
import type { latlongInterface } from "../utils/interface";

export interface MyLink {
  id: string;
  type: string;
  expiry_date: string;
  assigner: string;
  map_description: string | Record<string, string>;
  territory: string;
  territory_name: string | Record<string, string>;
  congregation_name: string;
  // Where the map is; missing for a map without a location.
  coordinates?: latlongInterface;
  // The other accounts on the same link, by name.
  partners: string[];
  // The account made this link and put itself on it.
  own?: boolean;
  // Where the map stands. total is 0 while its homes have not been counted,
  // and the other figures then say nothing.
  not_done?: number;
  not_home?: number;
  total?: number;
  progress?: number;
  // Instructions the conductor pinned on the map.
  pinned?: number;
}

// The last list, so My Maps opens without signal. Saved with its account, so
// another account on the phone never sees it.
const readSaved = (userId: string) => {
  if (!userId) return null;
  try {
    const saved = JSON.parse(safeStorage.get(MY_LINKS_KEY) ?? "null") as {
      userId: string;
      links: MyLink[];
      savedAt: number;
    } | null;
    if (saved?.userId !== userId) return null;
    const now = Date.now();
    const links = saved.links.filter(
      (link) => Date.parse(link.expiry_date) > now
    );
    return links.length > 0
      ? { links, savedAt: new Date(saved.savedAt) }
      : null;
  } catch {
    return null;
  }
};

/**
 * The unexpired links given to the signed-in account, across every
 * congregation. Follows them live and refetches when the tab comes back into
 * view: links are handed out and expire while the app sits in the background.
 * With them come the congregations and groups the account is a publisher in.
 * Every load announces the links it finds new (made for the account, or an
 * existing one it was added to). The map page mounts it too, only for the
 * announcement, so a second map is not missed while working the first.
 */
export default function useMyLinks() {
  const userId = (getUser("id") as string) ?? "";
  const [saved] = useState(() => readSaved(userId));
  const [links, setLinks] = useState<MyLink[]>(saved?.links ?? []);
  // The congregations the account is a publisher in, by name. A publisher may
  // read nothing of a congregation otherwise, so the route says it.
  const [congregations, setCongregations] = useState<string[]>([]);
  // Its groups there, by name, for feature flags. Kept as the same list while
  // unchanged, so a refresh doesn't identify the account to LaunchDarkly again.
  const [groups, setGroups] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(!saved);
  const [hasFailed, setHasFailed] = useState(false);
  // Kept when a later refresh fails, so weak signal does not wipe the list.
  const [updatedAt, setUpdatedAt] = useState<Date | null>(
    saved?.savedAt ?? null
  );
  const [isStale, setIsStale] = useState(false);

  const { t, i18n } = useTranslation();
  const { notifyInfo } = useNotification();
  const [, navigate] = useLocation();

  // The links already shown, so a later load can tell which ones are new. Null
  // until the first load: everything in that one was given earlier.
  const knownIds = useRef<Set<string> | null>(null);

  const load = async () => {
    // The map page mounts this for everyone, and a link opened without an
    // account has no links of its own to ask for.
    if (!getUser("id")) return;
    try {
      const response = (await callFunction("/assignments/mine", {
        method: "POST",
        requestKey: "my-links"
      })) as {
        assignments?: MyLink[];
        congregations?: string[];
        groups?: string[];
      };
      const latest = response.assignments ?? [];
      const known = knownIds.current;
      knownIds.current = new Set(latest.map((link) => link.id));
      setLinks(latest);
      safeStorage.set(
        MY_LINKS_KEY,
        JSON.stringify({ userId, links: latest, savedAt: Date.now() })
      );
      setCongregations(response.congregations ?? []);
      const latestGroups = response.groups ?? [];
      setGroups((current) =>
        current.join("\n") === latestGroups.join("\n") ? current : latestGroups
      );
      setHasFailed(false);
      setIsStale(false);
      setUpdatedAt(new Date());
      setIsLoading(false);
      if (!known) return;
      // Announced by the load, not by the event that started it: a load that
      // a newer one replaced never finishes, and its link must not go unsaid.
      for (const given of latest) {
        if (known.has(given.id) || given.own) continue;
        notifyInfo(
          t("myLinks.given", "You were given a map"),
          resolveLocalized(given.map_description, i18n.language),
          {
            label: t("myLinks.open", "Open"),
            onClick: () => navigate(`/map/${given.id}`)
          }
        );
      }
    } catch (error) {
      // A newer refresh replaced this one and will settle the state itself.
      if (isAbortError(error)) return;
      if (knownIds.current || saved) setIsStale(true);
      else setHasFailed(true);
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line @eslint-react/exhaustive-deps -- intentionally run on mount only
  }, []);

  useOnTabFocus(() => void load());

  // The backend sends an account only the links it made or was given; the
  // list route then says which of those are its own to work. The filter needs
  // "user=" to pass the list rule, and ~ because ?= on the relation never
  // passes the backend's realtime access check.
  useRealtimeSubscription(
    "assignments",
    () => void load(),
    {
      filter: `user="${userId}" || assignees ~ "${userId}"`,
      fields: PB_FIELDS.ASSIGNMENT_HOLDERS
    },
    [userId],
    !!userId
  );

  // Being taken off a link is the one change that subscription cannot carry:
  // the link no longer names the account. The backend says so on "my-maps",
  // which is its signal to this account's sessions, not a collection.
  useRealtimeSubscription(
    "my-maps",
    () => void load(),
    undefined,
    [userId],
    !!userId
  );

  return {
    links,
    congregations,
    groups,
    isLoading,
    hasFailed,
    isStale,
    updatedAt,
    refresh: load
  };
}

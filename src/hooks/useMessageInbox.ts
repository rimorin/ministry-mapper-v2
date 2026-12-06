import { useEffect, useState } from "react";
import { callFunction } from "../utils/pocketbase";
import useOnTabFocus from "./useOnTabFocus";
import useRealtimeSubscription from "./useRealtime";

export interface InboxThread {
  map: string;
  map_name: string | Record<string, string>;
  territory: string;
  unread: number;
  message: string;
  created_by: string;
  created: string;
}

// The maps with messages from publishers and conductors that no administrator
// has read yet. Off for anyone but an administrator, as the route is.
export default function useMessageInbox(
  congregation: string,
  enabled: boolean
) {
  // Kept with the congregation it was loaded for, so switching never shows
  // the last one's threads, even when the new load fails.
  const [inbox, setInbox] = useState<{
    congregation: string;
    threads: InboxThread[];
  }>({ congregation, threads: [] });

  const refresh = async () => {
    if (!enabled || !congregation) {
      setInbox((current) =>
        current.threads.length ? { congregation, threads: [] } : current
      );
      return;
    }
    try {
      const response = (await callFunction("/messages/inbox", {
        method: "POST",
        body: { congregation },
        requestKey: "message-inbox"
      })) as { threads: InboxThread[] };
      setInbox({ congregation, threads: response.threads });
    } catch {
      // A failed or replaced refresh keeps the list it had; the next nudge,
      // tab focus or opening the panel tries again.
    }
  };

  useEffect(() => {
    void refresh();
    // eslint-disable-next-line @eslint-react/exhaustive-deps -- React Compiler memoizes refresh
  }, [congregation, enabled]);

  useOnTabFocus(() => void refresh());

  // The backend's signal that a message from a publisher or conductor in one
  // of this account's congregations arrived, was read or went. Not a collection.
  useRealtimeSubscription(
    "message-inbox",
    () => void refresh(),
    undefined,
    [],
    enabled && !!congregation
  );

  return {
    threads: inbox.congregation === congregation ? inbox.threads : [],
    refresh
  };
}

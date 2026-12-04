import { useEffect, useState } from "react";
import { callFunction } from "../utils/pocketbase";
import useOnTabFocus from "./useOnTabFocus";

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
  const [threads, setThreads] = useState<InboxThread[]>([]);

  const refresh = async () => {
    if (!enabled || !congregation) {
      setThreads((current) => (current.length ? [] : current));
      return;
    }
    try {
      const response = (await callFunction("/messages/inbox", {
        method: "POST",
        body: { congregation },
        requestKey: "message-inbox"
      })) as { threads: InboxThread[] };
      setThreads(response.threads);
    } catch {
      // Polled on load, tab focus and opening the panel, so a failed or
      // replaced refresh keeps the list it had and the next one tries again.
    }
  };

  // Opening a map's messages reads them all, so it leaves the inbox at once.
  const dismiss = (map: string) =>
    setThreads((current) => current.filter((thread) => thread.map !== map));

  useEffect(() => {
    void refresh();
    // eslint-disable-next-line @eslint-react/exhaustive-deps -- React Compiler memoizes refresh
  }, [congregation, enabled]);

  useOnTabFocus(() => void refresh());

  return { threads, refresh, dismiss };
}

import { useEffect, useState } from "react";
import { callFunction, isAbortError } from "../utils/pocketbase";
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
      setThreads([]);
      return;
    }
    try {
      const response = (await callFunction("/messages/inbox", {
        method: "POST",
        body: { congregation },
        requestKey: "message-inbox"
      })) as { threads: InboxThread[] };
      setThreads(response.threads);
    } catch (error) {
      // A refresh that a newer one replaced leaves the list to that one.
      if (!isAbortError(error)) throw error;
    }
  };

  useEffect(() => {
    void refresh();
    // eslint-disable-next-line @eslint-react/exhaustive-deps -- React Compiler memoizes refresh
  }, [congregation, enabled]);

  useOnTabFocus(() => void refresh());

  return { threads, refresh };
}

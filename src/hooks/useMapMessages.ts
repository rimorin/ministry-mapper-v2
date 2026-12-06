import { useEffect, useId, useState } from "react";
import { RecordModel, RecordSubscribeOptions } from "pocketbase";
import useOnTabFocus from "./useOnTabFocus";
import useRealtimeSubscription from "./useRealtime";
import {
  MESSAGE_TYPES,
  PB_FIELDS,
  PB_SECURITY_HEADER_KEY
} from "../utils/constants";
import { getList, ignoreAbort, updateDataById } from "../utils/pocketbase";
import type { Message } from "../utils/interface";

const toMessage = (record: RecordModel): Message => ({
  id: record.id,
  message: record.message,
  created_by: record.created_by,
  read: record.read,
  pinned: record.pinned,
  created: new Date(record.created),
  type: record.type
});

export const isInstruction = (msg: Message) =>
  msg.pinned && msg.type === MESSAGE_TYPES.ADMIN;

// A map's messages, kept current. An administrator who opens them has read
// what publishers and conductors wrote there, including whatever arrives while
// they are open.
export default function useMapMessages(
  mapId: string,
  isAdmin: boolean,
  assignmentId?: string
) {
  // Kept with the map it was loaded for, so another map, or none once the
  // link expires, never shows this one's messages, even when its own load fails.
  const [list, setList] = useState<{ mapId: string; messages: Message[] }>({
    mapId,
    messages: []
  });
  // The map page and its messages panel each keep a list; a shared key would
  // let one cancel the other's load. One key across maps lets the next map's
  // load cancel a slower one for the last.
  const instance = useId();

  const markRead = (loaded: Message[]) => {
    if (!isAdmin) return;
    const unread = loaded.filter(
      (msg) => !msg.read && msg.type !== MESSAGE_TYPES.ADMIN
    );
    if (unread.length === 0) return;
    // Silent: the next load marks whatever this misses.
    Promise.all(
      unread.map((msg) =>
        updateDataById(
          "messages",
          msg.id,
          { read: true },
          { requestKey: `msg-read-${msg.id}` }
        )
      )
    ).catch(() => {});
  };

  const fetchMessages = async () => {
    const records = await getList("messages", {
      filter: `map="${mapId}"`,
      sort: "created",
      requestKey: `map-messages-${instance}`,
      fields: PB_FIELDS.MESSAGES
    });
    const loaded = records.map(toMessage);
    setList({ mapId, messages: loaded });
    markRead(loaded);
  };

  // Offline or failing, the list stays as it was until the next load.
  const load = () => {
    if (mapId) ignoreAbort(fetchMessages)().catch(() => {});
  };

  useEffect(() => {
    load();
    // oxlint-disable-next-line react/exhaustive-deps -- React Compiler memoizes load
  }, [mapId]);

  // Resubscribing on return does not replay what was missed while away.
  useOnTabFocus(load);

  useRealtimeSubscription(
    "messages",
    ({ action, record }) => {
      const msg = toMessage(record);
      if (action === "create") markRead([msg]);
      setList((prev) => {
        // Before this map's first load lands, events start its list.
        const messages = prev.mapId === mapId ? prev.messages : [];
        switch (action) {
          case "update":
            return {
              mapId,
              messages: messages.map((item) =>
                item.id === msg.id ? msg : item
              )
            };
          case "delete":
            return {
              mapId,
              messages: messages.filter((item) => item.id !== msg.id)
            };
          case "create":
            // The first load may already have it.
            return messages.some((item) => item.id === msg.id)
              ? prev
              : { mapId, messages: [...messages, msg] };
          default:
            return prev;
        }
      });
    },
    {
      filter: `map="${mapId}"`,
      fields: PB_FIELDS.MESSAGES,
      ...(assignmentId && {
        headers: { [PB_SECURITY_HEADER_KEY]: assignmentId }
      })
    } as RecordSubscribeOptions,
    [mapId, assignmentId],
    !!mapId
  );

  return list.mapId === mapId ? list.messages : [];
}

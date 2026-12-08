import { useEffect, useId, useState } from "react";
import { RecordModel, RecordSubscribeOptions } from "pocketbase";
import useOnSSEReconnect from "./useOnSSEReconnect";
import useOnTabFocus from "./useOnTabFocus";
import useRealtimeSubscription from "./useRealtime";
import {
  MESSAGE_TYPES,
  PB_FIELDS,
  PB_SECURITY_HEADER_KEY
} from "../utils/constants";
import { getList, ignoreAbort, updateDataById } from "../utils/pocketbase";
import {
  linkMessagesKey,
  loadAssignmentCache,
  saveAssignmentCache
} from "../utils/smartsync";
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
  // Keyed by map, so a switch or an expired link never shows another map's.
  // No map until a list arrives, so an empty start is never saved. A list
  // restored from the phone is not saved again, so its age still counts.
  const [list, setList] = useState<{
    mapId: string;
    messages: Message[];
    restored?: boolean;
  }>({ mapId: "", messages: [] });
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

  const load = () => {
    if (mapId) ignoreAbort(fetchMessages)().catch(() => {});
  };

  useEffect(() => {
    // A link's saved messages show until the live ones come, or without signal.
    const saved =
      assignmentId && mapId
        ? loadAssignmentCache<Message[]>(linkMessagesKey(assignmentId))
        : null;
    if (saved) {
      setList({
        mapId,
        messages: saved.map((msg) => ({
          ...msg,
          created: new Date(msg.created)
        })),
        restored: true
      });
    }
    load();
    // oxlint-disable-next-line react/exhaustive-deps -- React Compiler memoizes load
  }, [mapId]);

  useEffect(() => {
    if (assignmentId && mapId && list.mapId === mapId && !list.restored) {
      saveAssignmentCache(linkMessagesKey(assignmentId), list.messages);
    }
    // oxlint-disable-next-line react/exhaustive-deps -- saves each new list
  }, [list]);

  // Resubscribing does not replay what was missed while away, whether the
  // connection dropped or a background tab stalled it.
  useOnSSEReconnect(load, !!mapId);
  useOnTabFocus(load);

  useRealtimeSubscription(
    "messages",
    ({ action, record }) => {
      const msg = toMessage(record);
      if (action === "create") markRead([msg]);
      setList((prev) => {
        // Before this map's first load lands, events start its list.
        const messages = prev.mapId === mapId ? prev.messages : [];
        return {
          mapId,
          messages:
            action === "delete"
              ? messages.filter((item) => item.id !== msg.id)
              : messages.some((item) => item.id === msg.id)
                ? messages.map((item) => (item.id === msg.id ? msg : item))
                : [...messages, msg]
        };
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

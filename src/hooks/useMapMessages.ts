import { useEffect, useId, useState } from "react";
import { RecordModel, RecordSubscribeOptions } from "pocketbase";
import useNotification from "./useNotification";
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
  const [messages, setMessages] = useState<Array<Message>>([]);
  // The map page and its messages panel each keep a list; a shared key would
  // let one cancel the other's load.
  const instance = useId();
  const { runAction } = useNotification();

  const markRead = (loaded: Message[]) => {
    if (!isAdmin) return;
    const unread = loaded.filter(
      (msg) => !msg.read && msg.type !== MESSAGE_TYPES.ADMIN
    );
    if (unread.length === 0) return;
    void runAction(() =>
      Promise.all(
        unread.map((msg) =>
          updateDataById(
            "messages",
            msg.id,
            { read: true },
            { requestKey: `msg-read-${msg.id}` }
          )
        )
      )
    );
  };

  const fetchMessages = async () => {
    const records = await getList("messages", {
      filter: `map="${mapId}"`,
      sort: "created",
      requestKey: `map-messages-${mapId}-${instance}`,
      fields: PB_FIELDS.MESSAGES
    });
    const loaded = records.map(toMessage);
    setMessages(loaded);
    markRead(loaded);
  };

  useEffect(() => {
    if (!mapId) return;
    // Offline or failing, the list stays as it was until the next load.
    ignoreAbort(fetchMessages)().catch(() => {});
    // eslint-disable-next-line @eslint-react/exhaustive-deps -- React Compiler memoizes fetchMessages
  }, [mapId]);

  useRealtimeSubscription(
    "messages",
    ({ action, record }) => {
      const msg = toMessage(record);
      if (action === "create") markRead([msg]);
      setMessages((prev) => {
        switch (action) {
          case "update":
            return prev.map((item) => (item.id === msg.id ? msg : item));
          case "delete":
            return prev.filter((item) => item.id !== msg.id);
          case "create":
            return [...prev, msg];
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

  return messages;
}

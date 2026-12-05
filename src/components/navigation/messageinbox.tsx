import { useTranslation } from "react-i18next";
import { CircleCheck } from "lucide-react";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from "@/components/ui/empty";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle
} from "@/components/ui/item";
import ListPanel from "../common/list-panel";
import { resolveLocalized } from "../../utils/resolveLocalized";
import { daysAgo } from "../../utils/helpers/daysago";
import type { InboxThread } from "../../hooks/useMessageInbox";

interface MessageInboxProps {
  open: boolean;
  onClose: () => void;
  threads: InboxThread[];
  onOpenThread: (thread: InboxThread) => void;
}

const MessageInbox = ({
  open,
  onClose,
  threads,
  onOpenThread
}: MessageInboxProps) => {
  const { t, i18n } = useTranslation();

  return (
    <ListPanel
      open={open}
      onClose={onClose}
      title={t("messages.messages", "Messages")}
    >
      {threads.length === 0 ? (
        <Empty className="flex-1 p-6">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <CircleCheck aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle>{t("messages.caughtUp", "All caught up")}</EmptyTitle>
            <EmptyDescription>
              {t(
                "messages.inboxHint",
                "New messages from publishers and conductors show here until you open them."
              )}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <ItemGroup className="min-h-0 flex-1 gap-1 overflow-y-auto p-2">
          {threads.map((thread) => {
            const name = resolveLocalized(thread.map_name, i18n.language);
            // Many maps carry their territory's code as a word of the name,
            // like "103, Woodlands Ave (M05)"; a digit inside "Blk 10" is not
            // the code "1".
            const title =
              thread.territory &&
              !name.split(/[^\p{L}\p{N}]+/u).includes(thread.territory)
                ? `${thread.territory} · ${name}`
                : name;
            const created = new Date(thread.created);
            return (
              <Item
                key={thread.map}
                size="sm"
                className="hover:bg-muted"
                render={
                  <button type="button" onClick={() => onOpenThread(thread)} />
                }
              >
                <ItemContent className="min-w-0">
                  <ItemTitle className="truncate">{title}</ItemTitle>
                  <ItemDescription className="line-clamp-1">
                    {thread.created_by}: {thread.message}
                  </ItemDescription>
                </ItemContent>
                <ItemActions className="flex-col items-end gap-1 self-start">
                  <time className="text-xs text-muted-foreground">
                    {daysAgo(created) === 0
                      ? created.toLocaleTimeString(i18n.language, {
                          hour: "numeric",
                          minute: "2-digit"
                        })
                      : created.toLocaleDateString(i18n.language, {
                          day: "numeric",
                          month: "short"
                        })}
                  </time>
                  <span
                    className="rounded-full bg-(--mm-warning) px-1.5 text-xs font-medium text-black tabular-nums"
                    aria-label={t("messages.unreadCount", "{{count}} unread", {
                      count: thread.unread
                    })}
                  >
                    {thread.unread}
                  </span>
                </ItemActions>
              </Item>
            );
          })}
        </ItemGroup>
      )}
    </ListPanel>
  );
};

export default MessageInbox;

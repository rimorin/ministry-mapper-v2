import NiceModal from "@ebay/nice-modal-react";

import { useState, useEffect, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { useBaseUiDialog } from "@/components/common/base-ui-dialog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Bubble, BubbleContent } from "@/components/ui/bubble";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from "@/components/ui/empty";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea
} from "@/components/ui/input-group";
import { Label } from "@/components/ui/label";
import { Marker, MarkerContent } from "@/components/ui/marker";
import {
  Message,
  MessageContent,
  MessageFooter,
  MessageHeader
} from "@/components/ui/message";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport
} from "@/components/ui/message-scroller";
import { SheetContent } from "@/components/ui/sheet";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import {
  ArrowDown,
  ArrowUp,
  MessageSquare,
  MoreHorizontal,
  Pin,
  PinOff,
  Trash2,
  X
} from "lucide-react";
import useConfirm from "../../hooks/useConfirm";
import useNotification from "../../hooks/useNotification";
import { ANALYTICS_EVENTS, trackEvent } from "../../utils/analytics";
import {
  Message as MapMessage,
  UpdateAddressFeedbackModalProps
} from "../../utils/interface";
import {
  MESSAGE_TYPES,
  PB_FIELDS,
  PB_SECURITY_HEADER_KEY,
  USER_ACCESS_LEVELS
} from "../../utils/constants";
import { RecordModel, RecordSubscribeOptions } from "pocketbase";
import {
  createData,
  deleteDataById,
  getList,
  ignoreAbort,
  updateDataById
} from "../../utils/pocketbase";
import useRealtimeSubscription from "../../hooks/useRealtime";
import ComponentAuthorizer from "../navigation/authorizer";
import { useIsMobile } from "../../hooks/use-mobile";
import { daysAgo } from "../../utils/helpers/daysago";

const toMessage = (record: RecordModel): MapMessage => ({
  id: record.id,
  message: record.message,
  created_by: record.created_by,
  read: record.read,
  pinned: record.pinned,
  created: new Date(record.created),
  type: record.type
});

// An administrator who opens a map's messages has read what publishers and
// conductors wrote there, including whatever arrives while it is open.
const useMessages = (
  mapId: string,
  markRead: (messages: MapMessage[]) => void,
  assignmentId?: string
) => {
  const [messages, setMessages] = useState<Array<MapMessage>>([]);

  const fetchMessages = async () => {
    const records = await getList("messages", {
      filter: `map="${mapId}"`,
      sort: "created",
      requestKey: `map-messages-${mapId}`,
      fields: PB_FIELDS.MESSAGES
    });
    const loaded = records.map(toMessage);
    setMessages(loaded);
    markRead(loaded);
  };

  useEffect(() => {
    if (!mapId) return;
    ignoreAbort(fetchMessages)();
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
};

const UpdateMapMessages = NiceModal.create(
  ({
    name,
    mapId,
    policy,
    messageType,
    assignmentId
  }: UpdateAddressFeedbackModalProps) => {
    const { dialogProps, contentProps } = useBaseUiDialog();
    const isMobile = useIsMobile();
    const { t, i18n } = useTranslation();
    const { runAction } = useNotification();
    const { confirm } = useConfirm();
    const [text, setText] = useState("");
    const [pin, setPin] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const isAdmin =
      policy.userRole === USER_ACCESS_LEVELS.TERRITORY_SERVANT.CODE;

    const markRead = (loaded: MapMessage[]) => {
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
    const messages = useMessages(mapId, markRead, assignmentId);

    const isInstruction = (msg: MapMessage) =>
      msg.pinned && msg.type === MESSAGE_TYPES.ADMIN;
    const instructions = messages.filter(isInstruction);
    const thread = messages.filter((msg) => !isInstruction(msg));

    const dayLabel = (date: Date) => {
      const days = daysAgo(date);
      if (days === 0) return t("messages.today", "Today");
      if (days === 1) return t("messages.yesterday", "Yesterday");
      return date.toLocaleDateString(i18n.language, {
        day: "numeric",
        month: "short"
      });
    };
    const timeOf = (date: Date) =>
      date.toLocaleTimeString(i18n.language, {
        hour: "numeric",
        minute: "2-digit"
      });

    const send = async () => {
      if (!text.trim() || isSaving) return;
      await runAction(
        async () => {
          await createData(
            "messages",
            {
              map: mapId,
              message: text.trim(),
              congregation: policy.congregation,
              read: isAdmin,
              ...(pin && { pinned: true })
            },
            { requestKey: `create-msg-${mapId}` }
          );
          trackEvent(ANALYTICS_EVENTS.MESSAGE_SENT, { role: messageType });
          if (pin)
            trackEvent(ANALYTICS_EVENTS.MESSAGE_PINNED, { pinned: true });
          setText("");
          setPin(false);
        },
        { setLoading: setIsSaving }
      );
    };

    // Enter sends on a keyboard; a phone's Return starts a new line, and the
    // Enter that picks a word in an input method sends nothing.
    const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
      if (
        event.key === "Enter" &&
        !event.shiftKey &&
        !isMobile &&
        !event.nativeEvent.isComposing
      ) {
        event.preventDefault();
        void send();
      }
    };

    const unpin = (id: string) =>
      runAction(async () => {
        await updateDataById(
          "messages",
          id,
          { pinned: false },
          { requestKey: `msg-pin-${id}` }
        );
        trackEvent(ANALYTICS_EVENTS.MESSAGE_PINNED, { pinned: false });
      });

    const remove = async (id: string) => {
      const sure = await confirm({
        title: t("messages.deleteTitle", "Delete this message?"),
        message: t(
          "messages.deleteBody",
          "It is removed for everyone and can't be undone."
        ),
        confirmText: t("common.delete", "Delete"),
        variant: "danger"
      });
      if (!sure) return;
      await runAction(async () => {
        const deleted = await deleteDataById("messages", id, {
          requestKey: `msg-del-${id}`
        });
        if (deleted) trackEvent(ANALYTICS_EVENTS.MESSAGE_DELETED);
      });
    };

    const body = (
      <>
        <DialogHeader className="flex-row items-center gap-3 border-b px-4 py-3">
          <DialogTitle className="line-clamp-2 min-w-0 flex-1">
            {t("messages.messagesOn", "Messages on {{name}}", { name })}
          </DialogTitle>
          <DialogClose
            aria-label={t("common.close", "Close")}
            render={
              <Button variant="ghost" size="icon" className="size-8 shrink-0" />
            }
          >
            <X className="size-4" aria-hidden="true" />
          </DialogClose>
          <DialogDescription className="sr-only">
            {t(
              "messages.messagesDescription",
              "View and send messages for this territory map."
            )}
          </DialogDescription>
        </DialogHeader>

        {instructions.length > 0 && (
          <div className="border-b p-3">
            <Alert variant="info">
              <Pin aria-hidden="true" />
              <AlertTitle>
                {t("messages.instructions", "Instructions")}
              </AlertTitle>
              <AlertDescription>
                <ul className="space-y-1.5">
                  {instructions.map((msg) => (
                    <li
                      key={msg.id}
                      className="flex items-start gap-2 text-foreground"
                    >
                      <p className="min-w-0 flex-1 whitespace-pre-wrap wrap-break-word">
                        {msg.message}
                      </p>
                      {isAdmin && (
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="ghost"
                          className="relative -my-1 shrink-0 after:absolute after:-inset-1.5"
                          onClick={() => void unpin(msg.id)}
                          aria-label={t("messages.unpin", "Unpin")}
                        >
                          <PinOff />
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>
              </AlertDescription>
            </Alert>
          </div>
        )}

        {thread.length === 0 ? (
          <Empty className="min-h-0 flex-1 p-6">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <MessageSquare aria-hidden="true" />
              </EmptyMedia>
              <EmptyTitle>
                {t("messages.noMessages", "No messages yet")}
              </EmptyTitle>
              <EmptyDescription>
                {isAdmin
                  ? t(
                      "messages.emptyHintAdmin",
                      "Notes from publishers on this map show here. Pin an instruction for whoever works it."
                    )
                  : t(
                      "messages.emptyHint",
                      "Tell the admins about anything on this map they should fix, like a wrong unit number or a locked gate."
                    )}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <MessageScrollerProvider autoScroll defaultScrollPosition="end">
            <MessageScroller className="min-h-0 flex-1">
              <MessageScrollerViewport>
                <MessageScrollerContent className="gap-3 p-4">
                  {thread.map((msg, index) => {
                    const prev = thread[index - 1];
                    const newDay =
                      !prev ||
                      prev.created.toDateString() !==
                        msg.created.toDateString();
                    const newSender =
                      newDay ||
                      prev.created_by !== msg.created_by ||
                      prev.type !== msg.type;
                    const mine =
                      msg.type === messageType &&
                      msg.created_by === policy.userName;
                    return (
                      <MessageScrollerItem key={msg.id} messageId={msg.id}>
                        {newDay && (
                          <Marker variant="separator" className="mb-3 text-xs">
                            <MarkerContent>
                              {dayLabel(msg.created)}
                            </MarkerContent>
                          </Marker>
                        )}
                        <Message align={mine ? "end" : "start"}>
                          <MessageContent className="gap-1">
                            {newSender && (
                              <MessageHeader>{msg.created_by}</MessageHeader>
                            )}
                            <Bubble
                              align={mine ? "end" : "start"}
                              variant={mine ? "default" : "muted"}
                            >
                              <BubbleContent className="whitespace-pre-wrap">
                                {msg.message}
                              </BubbleContent>
                            </Bubble>
                            <MessageFooter className="gap-1.5">
                              <time>{timeOf(msg.created)}</time>
                              {mine && !isAdmin && msg.read && (
                                <span>· {t("messages.seen", "Seen")}</span>
                              )}
                              {isAdmin && (
                                <DropdownMenu>
                                  <DropdownMenuTrigger
                                    render={
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon-xs"
                                        className="relative text-muted-foreground after:absolute after:-inset-2.5"
                                        aria-label={t(
                                          "messages.options",
                                          "Options for the {{time}} message from {{name}}",
                                          {
                                            time: timeOf(msg.created),
                                            name: msg.created_by
                                          }
                                        )}
                                      />
                                    }
                                  >
                                    <MoreHorizontal />
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent
                                    align={mine ? "end" : "start"}
                                  >
                                    <DropdownMenuItem
                                      variant="destructive"
                                      onClick={() => void remove(msg.id)}
                                    >
                                      <Trash2 />
                                      {t("common.delete", "Delete")}
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              )}
                            </MessageFooter>
                          </MessageContent>
                        </Message>
                      </MessageScrollerItem>
                    );
                  })}
                </MessageScrollerContent>
              </MessageScrollerViewport>
              <MessageScrollerButton>
                <ArrowDown />
                <span className="sr-only">
                  {t("messages.scrollToLatest", "Jump to the latest")}
                </span>
              </MessageScrollerButton>
            </MessageScroller>
          </MessageScrollerProvider>
        )}

        <ComponentAuthorizer
          requiredPermission={USER_ACCESS_LEVELS.READ_ONLY.CODE}
          userPermission={policy.userRole}
        >
          <form
            className="border-t p-3"
            onSubmit={(event) => {
              event.preventDefault();
              void send();
            }}
          >
            <InputGroup>
              <InputGroupTextarea
                autoFocus={!isMobile}
                value={text}
                rows={2}
                onChange={(event) => setText(event.target.value)}
                onKeyDown={onKeyDown}
                placeholder={t("messages.enterMessage", "Enter message")}
                aria-label={t("messages.enterMessage", "Enter message")}
                className="min-h-0 p-3"
              />
              <InputGroupAddon align="block-end">
                {isAdmin && (
                  <Label className="gap-2 text-xs font-normal text-muted-foreground">
                    <Switch size="sm" checked={pin} onCheckedChange={setPin} />
                    {t("messages.pinAsInstruction", "Pin as instruction")}
                  </Label>
                )}
                <InputGroupButton
                  type="submit"
                  size="icon-sm"
                  variant="default"
                  className="ml-auto rounded-full"
                  disabled={isSaving || !text.trim()}
                  aria-label={t("messages.send", "Send")}
                >
                  {isSaving ? <Spinner aria-hidden="true" /> : <ArrowUp />}
                </InputGroupButton>
              </InputGroupAddon>
            </InputGroup>
          </form>
        </ComponentAuthorizer>
      </>
    );

    return (
      <Dialog {...dialogProps}>
        {isMobile ? (
          <SheetContent
            side="bottom"
            showCloseButton={false}
            className="h-[100dvh] gap-0 overflow-hidden p-0"
          >
            {body}
          </SheetContent>
        ) : (
          <DialogContent
            {...contentProps}
            className={cn(
              contentProps.className,
              "flex h-[min(85dvh,40rem)] flex-col gap-0 overflow-hidden p-0"
            )}
          >
            {body}
          </DialogContent>
        )}
      </Dialog>
    );
  }
);

export default UpdateMapMessages;

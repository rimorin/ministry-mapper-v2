import NiceModal, { useModal } from "@ebay/nice-modal-react";

import { useState, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Bubble, BubbleContent } from "@/components/ui/bubble";
import { Button } from "@/components/ui/button";
import { DialogDescription } from "@/components/ui/dialog";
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
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import {
  ArrowDown,
  ArrowUp,
  MessageSquare,
  Pin,
  PinOff,
  Trash2
} from "lucide-react";
import useConfirm from "../../hooks/useConfirm";
import useNotification from "../../hooks/useNotification";
import { ANALYTICS_EVENTS, trackEvent } from "../../utils/analytics";
import { UpdateAddressFeedbackModalProps } from "../../utils/interface";
import { MESSAGE_TYPES, USER_ACCESS_LEVELS } from "../../utils/constants";
import {
  createData,
  deleteDataById,
  updateDataById
} from "../../utils/pocketbase";
import useMapMessages, { isInstruction } from "../../hooks/useMapMessages";
import ComponentAuthorizer from "../navigation/authorizer";
import ListPanel from "../common/list-panel";
import { useIsMobile } from "../../hooks/use-mobile";
import { daysAgo } from "../../utils/helpers/daysago";

const UpdateMapMessages = NiceModal.create(
  ({
    name,
    mapId,
    policy,
    messageType,
    assignmentId
  }: UpdateAddressFeedbackModalProps) => {
    const modal = useModal();
    const isMobile = useIsMobile();
    const { t, i18n } = useTranslation();
    const { runAction } = useNotification();
    const { confirm } = useConfirm();
    const [text, setText] = useState("");
    const [pin, setPin] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const isAdmin =
      policy.userRole === USER_ACCESS_LEVELS.TERRITORY_SERVANT.CODE;

    const messages = useMapMessages(mapId, isAdmin, assignmentId);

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

    const setPinned = (id: string, pinned: boolean) =>
      runAction(async () => {
        const updated = await updateDataById(
          "messages",
          id,
          { pinned },
          { requestKey: `msg-pin-${id}` }
        );
        if (updated) trackEvent(ANALYTICS_EVENTS.MESSAGE_PINNED, { pinned });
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

    return (
      <ListPanel
        open={modal.visible}
        onClose={() => {
          modal.resolve();
          void modal.hide();
        }}
        onClosed={modal.remove}
        className="h-[min(85dvh,40rem)] sm:max-w-[425px]"
        title={t("messages.messagesOn", "Messages on {{name}}", { name })}
      >
        <DialogDescription className="sr-only">
          {t(
            "messages.messagesDescription",
            "View and send messages for this territory map."
          )}
        </DialogDescription>

        {instructions.length > 0 && (
          <div className="max-h-[40%] overflow-y-auto border-b p-3">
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
                          onClick={() => void setPinned(msg.id, false)}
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
          <Empty className="min-h-0 flex-1 justify-center-safe overflow-y-auto p-6">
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
                    const time = timeOf(msg.created);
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
                            <MessageFooter className="gap-2">
                              <time>{time}</time>
                              {mine && !isAdmin && msg.read && (
                                <span>· {t("messages.seen", "Seen")}</span>
                              )}
                              {isAdmin && msg.type === MESSAGE_TYPES.ADMIN && (
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon-xs"
                                  className="relative text-muted-foreground after:absolute after:-inset-x-1 after:-inset-y-2.5"
                                  onClick={() => void setPinned(msg.id, true)}
                                  aria-label={t(
                                    "messages.pinLabel",
                                    "Pin the {{time}} message as an instruction",
                                    { time }
                                  )}
                                >
                                  <Pin />
                                </Button>
                              )}
                              {isAdmin && (
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon-xs"
                                  className="relative text-muted-foreground after:absolute after:-inset-x-1 after:-inset-y-2.5 hover:text-destructive"
                                  onClick={() => void remove(msg.id)}
                                  aria-label={t(
                                    "messages.deleteLabel",
                                    "Delete the {{time}} message from {{name}}",
                                    {
                                      time,
                                      name: msg.created_by
                                    }
                                  )}
                                >
                                  <Trash2 />
                                </Button>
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
            className="border-t p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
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
      </ListPanel>
    );
  }
);

export default UpdateMapMessages;

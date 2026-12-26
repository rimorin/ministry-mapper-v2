import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Check, Ban, X, StickyNote } from "lucide-react";
import * as m from "motion/react-m";
import { AnimatePresence } from "motion/react";
import { iconSwap, remoteChangeTint } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { STATUS_CODES } from "../../utils/constants";
import { type unitProps } from "../../utils/interface";
import NotHomeIcon from "./nothome";

const StatusIcon = ({ status }: { status: string }) => {
  switch (status) {
    case STATUS_CODES.DONE:
      return <Check className="size-6 text-status-done stroke-[2.5]" />;
    case STATUS_CODES.DO_NOT_CALL:
      return <Ban className="size-5 text-status-dnc stroke-[2.5]" />;
    default:
      return null;
  }
};

const MAX_VISIBLE_TYPES = 2;

const AddressStatus = (props: unitProps) => {
  const {
    type: householdType,
    note,
    status: currentStatus,
    nhcount,
    defaultOption = ""
  } = props;

  const filtered = householdType?.filter((t) => t.id !== defaultOption) ?? [];
  const visible = filtered.slice(0, MAX_VISIBLE_TYPES);
  const overflow = filtered.length - MAX_VISIBLE_TYPES;
  const hasSecondary = filtered.length > 0 || note;

  const isNotHome = currentStatus === STATUS_CODES.NOT_HOME;
  const isInvalid = currentStatus === STATUS_CODES.INVALID;

  return (
    <AnimatePresence mode="popLayout" initial={false}>
      {isInvalid ? (
        <m.div
          key="invalid"
          className="flex items-center justify-center w-full h-full"
          variants={iconSwap}
          initial="hidden"
          animate="show"
          exit="exit"
        >
          <X className="size-5 text-status-invalid stroke-[2.5]" />
        </m.div>
      ) : (
        <m.div
          key={currentStatus}
          className="flex flex-col items-center justify-center gap-0.5 w-full h-full py-1"
          variants={iconSwap}
          initial="hidden"
          animate="show"
          exit="exit"
        >
          <div className="flex items-center justify-center">
            {isNotHome ? (
              <NotHomeIcon nhcount={nhcount} iconClassName="size-5" />
            ) : (
              <StatusIcon status={currentStatus} />
            )}
          </div>
          {hasSecondary && (
            <div className="flex items-center justify-center gap-0.5 flex-wrap max-w-full px-0.5">
              {note && (
                <span className="relative">
                  <StickyNote className="size-4 text-warning shrink-0" />
                  {/* Text, not aria-label: Sentry records the labels of what is
                      tapped, and notes are private. */}
                  <span className="sr-only">{note}</span>
                </span>
              )}
              {visible.map((t) => (
                <span
                  key={t.id}
                  className="text-sm leading-none bg-foreground/15 border border-foreground/20 text-foreground font-semibold px-1.5 py-0.5 rounded min-w-5 text-center"
                >
                  {t.code}
                </span>
              ))}
              {overflow > 0 && (
                <span className="text-sm leading-none text-foreground font-semibold">
                  +{overflow}
                </span>
              )}
            </div>
          )}
        </m.div>
      )}
    </AnimatePresence>
  );
};

export default AddressStatus;

// Info blue, not orange: orange already means "not home" on the same cell.
export const PendingSyncDot = () => {
  const { t } = useTranslation();
  return (
    <span
      role="img"
      aria-label={t("smartSync.pendingDot", "Waiting to sync")}
      className="pointer-events-none absolute top-[3px] right-[3px] size-[7px] rounded-full bg-info"
    />
  );
};

const TINT: Record<string, string> = {
  [STATUS_CODES.DEFAULT]: "bg-status-notdone/20",
  [STATUS_CODES.DONE]: "bg-status-done/25",
  [STATUS_CODES.NOT_HOME]: "bg-status-nothome/25",
  [STATUS_CODES.DO_NOT_CALL]: "bg-status-dnc/25",
  [STATUS_CODES.INVALID]: "bg-status-invalid/25"
};

// Someone else changed the unit when its status and the server's time change
// together: your own tap changes only the status, and its echo only the time.
// Only between two live lists: the one that replaces a saved copy brings every
// change since the copy was saved, none of them just made.
export const RemoteChangeTint = ({
  status,
  updated,
  byMe,
  savedCopy = false
}: {
  status: string;
  updated?: number;
  byMe: boolean;
  savedCopy?: boolean;
}) => {
  const [seen, setSeen] = useState({ status, updated, savedCopy });
  const [flash, setFlash] = useState(0);
  if (
    seen.status !== status ||
    seen.updated !== updated ||
    seen.savedCopy !== savedCopy
  ) {
    setSeen({ status, updated, savedCopy });
    if (
      !byMe &&
      !seen.savedCopy &&
      seen.status !== status &&
      seen.updated !== updated
    ) {
      setFlash(flash + 1);
    }
  }
  if (!flash) return null;

  return (
    <m.span
      key={flash}
      aria-hidden
      className={cn("pointer-events-none absolute inset-0 -z-10", TINT[status])}
      variants={remoteChangeTint}
      animate="show"
      onAnimationComplete={() => setFlash(0)}
    />
  );
};

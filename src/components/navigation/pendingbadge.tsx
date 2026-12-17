import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { useTranslation } from "react-i18next";

interface PendingBadgeProps {
  count: number;
  className?: string;
}

export default function PendingBadge({ count, className }: PendingBadgeProps) {
  const { t } = useTranslation();
  const label = t(
    "smartSync.pendingCount",
    "{{count}} changes waiting to sync",
    {
      count
    }
  );
  return (
    <Badge
      variant="outline"
      className={cn(
        "gap-[5px] text-sm tabular-nums text-warning border-transparent [animation:status-pulse_2s_ease-in-out_infinite] motion-reduce:[animation:none]",
        className
      )}
      title={label}
    >
      <span aria-hidden="true">📤</span>
      <span aria-hidden="true">{count}</span>
      <span className="sr-only">{label}</span>
    </Badge>
  );
}

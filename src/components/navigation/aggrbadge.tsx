import { Badge } from "@/components/ui/badge";
import * as m from "motion/react-m";
import { cn } from "@/lib/utils";
import { aggregateBadgeProp } from "../../utils/interface";
import useAnimatedCounter from "../../hooks/useAnimatedCounter";

const AggregationBadge = ({
  aggregate = 0,
  width,
  className,
  size = "md"
}: aggregateBadgeProp) => {
  const displayed = useAnimatedCounter(aggregate);
  const urgency = aggregate > 90 ? "high" : aggregate > 70 ? "medium" : "low";
  const defaultWidth =
    size === "sm" ? "2.5rem" : size === "lg" ? "3.5rem" : "3rem";

  return (
    <span className={cn("mx-1 shrink-0", className)}>
      <Badge
        className={cn(
          "rounded-full tabular-nums",
          size === "sm" && "h-4 text-[10px]",
          size === "md" && "h-5 text-xs",
          size === "lg" && "h-6 text-sm",
          urgency === "high" && "bg-destructive text-white",
          urgency === "medium" && "bg-warning text-warning-foreground",
          urgency === "low" && "bg-success text-success-foreground"
        )}
        style={{ width: width ?? defaultWidth }}
      >
        <m.span>{displayed}</m.span>%
      </Badge>
    </span>
  );
};

export default AggregationBadge;

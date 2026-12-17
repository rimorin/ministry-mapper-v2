import { Badge } from "@/components/ui/badge";
import * as m from "motion/react-m";
import { cn } from "@/lib/utils";
import { aggregateBadgeProp } from "../../utils/interface";
import useAnimatedCounter from "../../hooks/useAnimatedCounter";

export const progressLevel = (aggregate: number) =>
  aggregate > 90 ? "high" : aggregate > 70 ? "medium" : "low";

const AggregationBadge = ({
  aggregate = 0,
  width,
  className,
  size = "md"
}: aggregateBadgeProp) => {
  const displayed = useAnimatedCounter(aggregate);
  const progress = progressLevel(aggregate);
  const defaultWidth =
    size === "sm" ? "2.5rem" : size === "lg" ? "3.5rem" : "3rem";

  return (
    <span className={cn("mx-1 shrink-0", className)}>
      <Badge
        className={cn(
          "gap-0 rounded-full tabular-nums",
          size === "sm" && "h-4 text-[10px]",
          size === "md" && "h-5 text-xs",
          size === "lg" && "h-6 text-sm",
          progress === "high" && "bg-success text-success-foreground",
          progress === "medium" &&
            "border-success/30 bg-success/10 text-success",
          progress === "low" && "border-border bg-background text-foreground"
        )}
        style={{ width: width ?? defaultWidth }}
      >
        <m.span>{displayed}</m.span>%
      </Badge>
    </span>
  );
};

export default AggregationBadge;

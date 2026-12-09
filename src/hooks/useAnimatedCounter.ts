import { useEffect } from "react";
import { useReducedMotion, useSpring, useTransform } from "motion/react";

// Render the result as the only child of an m.* element: Motion then writes
// each frame straight to the text, without re-rendering React.
export default function useAnimatedCounter(target: number) {
  const shouldReduceMotion = useReducedMotion();
  const spring = useSpring(target, { visualDuration: 0.4, bounce: 0 });

  // MotionConfig's reducedMotion covers m.* animations, not useSpring.
  useEffect(() => {
    if (shouldReduceMotion) spring.jump(target);
    else spring.set(target);
  }, [target, spring, shouldReduceMotion]);

  return useTransform(() => Math.round(spring.get()));
}

import { stagger, type Transition, type Variants } from "motion/react";

// The app's timing scale, in seconds; CSS mirrors it as --motion-fast/base/slow
// in index.css and Tailwind classes use duration-150/250/400. fast: presses,
// colour changes and exits. base: fades and most entrances. slow: deliberate
// moments. Ambient loops, chart draw-ins and map flights keep their own timing.
export const duration = { fast: 0.15, base: 0.25, slow: 0.4 } as const;

// The two springs. Calm moves anything large, such as pages, panels and cards,
// with no overshoot because the page moves with it. Close to the 200 ms the
// shadcn sidebar takes, so the two read as one motion when the navigation
// folds as the assistant opens.
export const springCalm: Transition = {
  type: "spring",
  visualDuration: duration.base,
  bounce: 0
};

// Pop is for small things that should feel tactile: status icons, badges,
// the completion check. Status icons and badges change many times a session,
// so the overshoot stays small.
export const springPop: Transition = {
  type: "spring",
  visualDuration: duration.base,
  bounce: 0.2
};

const fade = { duration: duration.base, ease: "linear" } as const;

export const exitFast = { duration: duration.fast, ease: "easeOut" } as const;

// Transforms → the calm spring, since these move whole cards and pages, where
// an overshoot reads as a wobble; opacity → linear fade. MotionConfig makes
// this the default for every m.* element, so variants that use it leave
// their transition out.
export const enterTransition: Transition = {
  default: springCalm,
  opacity: fade
};

// The same, held back. A top-level delay is ignored once a transition sets
// per-value timing, so the delay goes on each value.
export const enterAfter = (delay: number): Transition => ({
  default: { ...springCalm, delay },
  opacity: { ...fade, delay }
});

// The docked panel's contents: in from the edge as the panel widens.
export const panelContent: Variants = {
  hidden: { opacity: 0, x: 24 },
  show: { opacity: 1, x: 0 }
};

// Matches the .map-content CSS transition duration in index.css.
// Table entrance animations use this as their base delay so they start
// after the page fade-in completes.
const PAGE_ENTER_DELAY = duration.fast;

// Grid cells and headers step 40 ms apart, capped so a tall building is not
// still filling in a second later; past the cap the rest arrive together.
const gridDelay = (steps: number) =>
  PAGE_ENTER_DELAY + Math.min(steps * 0.04, 0.4);

export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1 },
  exit: { opacity: 0, transition: { duration: duration.fast } }
};

// Delayed variant of fadeIn — lets a dialog finish opening before its content fades in.
export const fadeInDelayed: Variants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { ...fade, delay: 0.2 }
  }
};

export const fadeSlideUp: Variants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0 }
};

export const fadeSlideDown: Variants = {
  hidden: { opacity: 0, y: -8 },
  show: { opacity: 1, y: 0 }
};

export const fadeZoom: Variants = {
  hidden: { opacity: 0, scale: 0.92 },
  show: { opacity: 1, scale: 1 }
};

// Diagonal wave for grid/table cells. Pass custom={{ row, col }} on each m.* element.
// Cells along the same top-left→bottom-right diagonal animate simultaneously.
// Opacity-only: the staggered delay creates the wave, while a linear opacity tween
// stays on the compositor (GPU) instead of running a per-cell spring on the main thread.
export const diagonalCell: Variants = {
  hidden: { opacity: 0 },
  show: ({ row, col }: { row: number; col: number }) => ({
    opacity: 1,
    transition: { ...fade, delay: gridDelay(row + col) }
  })
};

// Parent that cascades children's entrance via stagger. delay: seconds
// before the first child animates.
export const staggerContainer = (gap = 0.08, delay = 0): Variants => ({
  hidden: {},
  show: { transition: { delayChildren: stagger(gap, { startDelay: delay }) } }
});

// Column headers (top row) — stagger left → right, each cell slides in from left.
export const columnHeader: Variants = {
  hidden: { opacity: 0, x: -16 },
  show: ({ index }: { index: number }) => ({
    opacity: 1,
    x: 0,
    transition: enterAfter(gridDelay(index))
  })
};

// Row headers (left column) — stagger top → bottom, each cell slides in from above.
export const rowHeader: Variants = {
  hidden: { opacity: 0, y: -10 },
  show: ({ index }: { index: number }) => ({
    opacity: 1,
    y: 0,
    transition: enterAfter(gridDelay(index))
  })
};

// Sortable list item entrance — staggers in by position. dnd-kit animates the
// reorder itself, so these carry no `layout`. Pass custom={{ delayIndex }}.
export const sortableItemEnter: Variants = {
  hidden: { opacity: 0, y: 6 },
  show: ({ delayIndex }: { delayIndex: number }) => ({
    opacity: 1,
    y: 0,
    transition: enterAfter(Math.min(delayIndex * 0.035, 0.35))
  })
};

// A card in a list that changes while it is on screen: staggers in by position
// on load, rises in alone when it arrives later, and fades out quickly when it
// goes. Pass custom={index} on each item, under an AnimatePresence.
export const listItemPresence: Variants = {
  hidden: { opacity: 0, y: 12 },
  show: (index: number) => ({
    opacity: 1,
    y: 0,
    transition: enterAfter(Math.min(index * 0.05, 0.3))
  }),
  exit: {
    opacity: 0,
    scale: 0.98,
    transition: exitFast
  }
};

// Completion checkmark entrance: a spring with a slight overshoot, for reward feedback.
export const checkEnter: Variants = {
  hidden: { opacity: 0, scale: 0.5, rotate: -15 },
  show: {
    opacity: 1,
    scale: 1,
    rotate: 0,
    transition: {
      default: springPop,
      opacity: { duration: duration.fast, ease: "linear" }
    }
  }
};

// One icon replacing another in place, under AnimatePresence: the new one
// pops in, the old one shrinks away fast.
export const iconSwap: Variants = {
  hidden: { opacity: 0, scale: 0.5 },
  show: { opacity: 1, scale: 1, transition: springPop },
  exit: { opacity: 0, scale: 0.4, transition: exitFast }
};

// Count badge pop — spring scale entrance, replayed on every count change via
// key-remount. Draws the eye when an assignment/message count appears or increments.
export const countPop: Variants = {
  hidden: { opacity: 0, scale: 0.5 },
  show: {
    opacity: 1,
    scale: 1,
    transition: springPop
  },
  exit: {
    opacity: 0,
    scale: 0.6,
    transition: exitFast
  }
};

// A cell someone else just changed: a wash that holds a moment, then fades.
// Replayed on every such change via key-remount, like countPop.
export const remoteChangeTint: Variants = {
  show: {
    opacity: [1, 1, 0],
    transition: { duration: 1.6, times: [0, 0.25, 1], ease: "easeOut" }
  }
};

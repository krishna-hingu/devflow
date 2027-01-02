import type { Transition, Variants } from 'motion/react';

export const MOTION_EASE = [0.22, 1, 0.36, 1] as const;

export const MOTION_TRANSITION = {
  fast: { duration: 0.14, ease: MOTION_EASE } satisfies Transition,
  base: { duration: 0.19, ease: MOTION_EASE } satisfies Transition,
  slow: { duration: 0.24, ease: MOTION_EASE } satisfies Transition,
  press: { duration: 0.11, ease: MOTION_EASE } satisfies Transition,
};

export const pageEntryVariants: Variants = {
  initial: { opacity: 0, y: 8 },
  animate: {
    opacity: 1,
    y: 0,
    transition: MOTION_TRANSITION.base,
  },
  exit: {
    opacity: 0,
    y: -4,
    transition: MOTION_TRANSITION.fast,
  },
};

export const dialogBackdropVariants: Variants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: MOTION_TRANSITION.fast },
  exit: { opacity: 0, transition: MOTION_TRANSITION.fast },
};

export const dialogPanelVariants: Variants = {
  initial: { opacity: 0, scale: 0.98, y: 6 },
  animate: { opacity: 1, scale: 1, y: 0, transition: MOTION_TRANSITION.base },
  exit: { opacity: 0, scale: 0.98, y: 4, transition: MOTION_TRANSITION.fast },
};

export const drawerVariants: Variants = {
  initial: { x: '-100%', opacity: 0.8 },
  animate: { x: 0, opacity: 1, transition: MOTION_TRANSITION.slow },
  exit: { x: '-100%', opacity: 0.8, transition: MOTION_TRANSITION.base },
};

export const toastVariants: Variants = {
  initial: { opacity: 0, x: 16, scale: 0.98 },
  animate: { opacity: 1, x: 0, scale: 1, transition: MOTION_TRANSITION.base },
  exit: { opacity: 0, x: 16, scale: 0.98, transition: MOTION_TRANSITION.fast },
};

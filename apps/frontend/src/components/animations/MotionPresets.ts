import type { Transition, Variants } from "motion/react";

export const MOTION_EASE_OUT = [0.22, 1, 0.36, 1] as const;

export const SECTION_VIEWPORT = {
  once: true,
  amount: 0.12,
} as const;

export const FAST_TRANSITION: Transition = {
  duration: 0.22,
  ease: MOTION_EASE_OUT,
};

export const BASE_TRANSITION: Transition = {
  duration: 0.44,
  ease: MOTION_EASE_OUT,
};

export const SECTION_REVEAL_VARIANTS: Variants = {
  hidden: { opacity: 0, y: 18 },
  visible: {
    opacity: 1,
    y: 0,
    transition: BASE_TRANSITION,
  },
};

export const STAGGER_GRID_VARIANTS: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.06,
      delayChildren: 0.04,
    },
  },
};

export const STAGGER_ITEM_VARIANTS: Variants = {
  hidden: { opacity: 0, y: 14 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.38, ease: MOTION_EASE_OUT },
  },
};

export const ROLE_PANEL_VARIANTS: Variants = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.28, ease: MOTION_EASE_OUT },
  },
  exit: {
    opacity: 0,
    y: -8,
    transition: { duration: 0.18, ease: MOTION_EASE_OUT },
  },
};

export const MODAL_BACKDROP_VARIANTS: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.2 } },
  exit: { opacity: 0, transition: { duration: 0.16 } },
};

export const MODAL_DIALOG_VARIANTS: Variants = {
  hidden: { opacity: 0, y: 16, scale: 0.985 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.26, ease: MOTION_EASE_OUT },
  },
  exit: {
    opacity: 0,
    y: 12,
    scale: 0.985,
    transition: { duration: 0.18, ease: MOTION_EASE_OUT },
  },
};

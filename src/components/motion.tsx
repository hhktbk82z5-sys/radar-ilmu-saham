"use client";

import { motion, type Variants } from "framer-motion";
import type { ReactNode } from "react";

const EASE = [0.22, 1, 0.36, 1] as const;

/** Outgoing view fades/slides out swiftly; incoming view animates in and staggers its children. */
export const pageVariants: Variants = {
  initial: { opacity: 0, y: 14 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.26, ease: EASE, when: "beforeChildren", staggerChildren: 0.04 },
  },
  exit: { opacity: 0, y: -8, transition: { duration: 0.2, ease: EASE } },
};

/** A single staggered child (card / row / panel). */
export const itemVariants: Variants = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.32, ease: EASE } },
};

/** Standalone stagger container (for grids nested below the page root). */
export const staggerContainer: Variants = {
  initial: {},
  animate: { transition: { staggerChildren: 0.04 } },
};

/** Wraps an active view so it transitions under <AnimatePresence mode="wait">. */
export function Page({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div variants={pageVariants} initial="initial" animate="animate" exit="exit" className={className}>
      {children}
    </motion.div>
  );
}

/** A staggered entrance item; inherits the parent container's animate state. */
export function Item({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div variants={itemVariants} className={className}>
      {children}
    </motion.div>
  );
}

export { motion, AnimatePresence } from "framer-motion";

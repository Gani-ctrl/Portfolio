import type { ReactNode } from "react";
import { motion } from "motion/react";
import {
  SECTION_REVEAL_VARIANTS,
  SECTION_VIEWPORT,
} from "@/components/animations/MotionPresets";

interface SectionHeaderProps {
  eyebrow: string;
  title: string;
  description: string;
  icon?: ReactNode;
  action?: ReactNode;
}

export function SectionHeader({
  eyebrow,
  title,
  description,
  icon,
  action,
}: SectionHeaderProps) {
  return (
    <motion.header
      variants={SECTION_REVEAL_VARIANTS}
      initial="hidden"
      whileInView="visible"
      viewport={SECTION_VIEWPORT}
      className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
    >
      <div className="max-w-2xl">
        <div className="mb-3 flex items-center gap-2.5">
          {icon && (
            <span
              className="inline-flex items-center justify-center text-[var(--accent-gold)]"
              aria-hidden="true"
            >
              {icon}
            </span>
          )}
          <span className="font-mono-code text-[11px] font-medium tracking-[0.22em] text-[var(--accent-gold)] uppercase">
            {eyebrow}
          </span>
          <span
            className="h-px w-10 bg-gradient-to-r from-[var(--accent-gold)]/70 to-transparent"
            aria-hidden="true"
          />
        </div>

        <h2 className="text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
          {title}
        </h2>

        <p className="mt-3 text-base leading-relaxed text-[var(--text-secondary)]">
          {description}
        </p>
      </div>

      {action && <div className="shrink-0">{action}</div>}
    </motion.header>
  );
}

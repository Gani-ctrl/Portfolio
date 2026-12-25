import { Award } from "lucide-react";
import { motion } from "motion/react";
import type { CertificateDto } from "@portfolio/shared-types";
import { STAGGER_ITEM_VARIANTS } from "@/components/animations/MotionPresets";
import { CertLogo } from "@/components/common/CertLogo";

interface CertificationCardProps {
  certificate: CertificateDto;
  onSelect: (certificate: CertificateDto) => void;
}

/**
 * Horizontal Business-Card Layout:
 * Left: Official issuer logo
 * Center: Full certificate name
 * Right: Subtle credential seal icon
 */
export function CertificationCard({
  certificate,
  onSelect,
}: CertificationCardProps) {
  return (
    <motion.button
      type="button"
      variants={STAGGER_ITEM_VARIANTS}
      onClick={() => onSelect(certificate)}
      className="surface-card group flex min-h-[108px] w-full items-center justify-between gap-4 rounded-2xl px-5 py-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--border-strong)] hover:shadow-[var(--shadow-elevated)]"
    >
      <div className="flex w-20 shrink-0 items-center justify-start">
        <CertLogo logoKey={certificate.logoKey} className="h-8 w-full" />
      </div>

      <div className="h-10 w-px shrink-0 bg-[var(--border-subtle)]" aria-hidden="true" />

      <div className="min-w-0 flex-1">
        <h3 className="text-sm leading-snug font-semibold text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent-gold)]">
          {certificate.name}
        </h3>
      </div>

      <span
        className="inline-flex shrink-0 items-center justify-center text-[var(--accent-gold)] transition-transform duration-200 group-hover:scale-110"
        aria-hidden="true"
      >
        <Award className="h-5 w-5" />
      </span>
    </motion.button>
  );
}

import { ArrowUpRight, Award } from "lucide-react";
import { motion } from "motion/react";
import type { CertificateDto } from "@portfolio/shared-types";
import {
  SECTION_VIEWPORT,
  STAGGER_GRID_VARIANTS,
} from "@/components/animations/MotionPresets";
import { CertificationCard } from "@/components/cards/CertificationCard";
import { SectionHeader } from "@/components/common/SectionHeader";

interface CertificatesSectionProps {
  certificates: CertificateDto[];
  onOpenCertificate: (certificate: CertificateDto) => void;
  onViewAll: () => void;
}

export function CertificatesSection({
  certificates,
  onOpenCertificate,
  onViewAll,
}: CertificatesSectionProps) {
  return (
    <section id="certificates" className="scroll-mt-20 py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="MY CERTIFICATIONS"
          title="Certificates"
          description="Professional certifications and verified learning achievements."
          icon={<Award className="h-4 w-4" />}
          action={
            <button
              type="button"
              onClick={onViewAll}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--accent-gold)] transition-colors hover:text-[var(--text-primary)]"
            >
              <span>View All Certificates</span>
              <ArrowUpRight className="h-4 w-4" />
            </button>
          }
        />

        <motion.div
          variants={STAGGER_GRID_VARIANTS}
          initial="hidden"
          whileInView="visible"
          viewport={SECTION_VIEWPORT}
          className="grid grid-cols-1 gap-5 md:grid-cols-3"
        >
          {certificates.map((certificate) => (
            <CertificationCard
              key={certificate.id}
              certificate={certificate}
              onSelect={onOpenCertificate}
            />
          ))}
        </motion.div>
      </div>
    </section>
  );
}

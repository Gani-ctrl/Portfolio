import { useMemo } from "react";
import { Award } from "lucide-react";
import type { CertificateDto } from "@portfolio/shared-types";
import { SectionHeader } from "@/components/common/SectionHeader";
import { CertificateTierColumn } from "./CertificateTierColumn";
import { distributeIntoThreeTiers } from "./certificateTierMath";

interface CertificatesSectionProps {
  certificates: CertificateDto[];
  onOpenCertificate: (certificate: CertificateDto) => void;
}

export function CertificatesSection({
  certificates,
  onOpenCertificate,
}: CertificatesSectionProps) {
  const publishedCertificates = useMemo(
    () => certificates.filter((c) => c.isPublished !== false),
    [certificates],
  );

  const [col1, col2, col3] = useMemo(
    () => distributeIntoThreeTiers(publishedCertificates),
    [publishedCertificates],
  );

  return (
    <section id="certificates" className="scroll-mt-20 py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="MY CERTIFICATIONS"
          title="Certificates"
          description="Professional certifications and verified learning achievements."
          icon={<Award className="h-4 w-4" />}
        />

        {publishedCertificates.length === 0 ? (
          <div className="surface-card rounded-2xl p-8 text-center text-sm text-[var(--text-secondary)]">
            No published certificates available yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-6 lg:grid-cols-3 lg:gap-7">
            <CertificateTierColumn
              columnLabel="Primary certifications tier"
              certificates={col1}
              accent="gold"
              onOpenCertificate={onOpenCertificate}
            />
            <CertificateTierColumn
              columnLabel="Core certifications tier"
              certificates={col2}
              accent="blue"
              onOpenCertificate={onOpenCertificate}
            />
            <div className="md:col-span-2 md:mx-auto md:w-full md:max-w-[344px] lg:col-span-1 lg:max-w-none">
              <CertificateTierColumn
                columnLabel="Specialized certifications tier"
                certificates={col3}
                accent="blue"
                onOpenCertificate={onOpenCertificate}
              />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

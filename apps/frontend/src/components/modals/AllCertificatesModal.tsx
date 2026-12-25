import { Award, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type { CertificateDto } from "@portfolio/shared-types";
import {
  MODAL_BACKDROP_VARIANTS,
  MODAL_DIALOG_VARIANTS,
} from "@/components/animations/MotionPresets";
import { CertLogo } from "@/components/common/CertLogo";
import { useEscapeKey } from "@/hooks/useEscapeKey";

interface AllCertificatesModalProps {
  open: boolean;
  certificates: CertificateDto[];
  onClose: () => void;
  onSelectCertificate: (certificate: CertificateDto) => void;
}

export function AllCertificatesModal({
  open,
  certificates,
  onClose,
  onSelectCertificate,
}: AllCertificatesModalProps) {
  useEscapeKey(open, onClose);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="all-certs-title"
          variants={MODAL_BACKDROP_VARIANTS}
          initial="hidden"
          animate="visible"
          exit="exit"
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
        >
          <motion.div
            variants={MODAL_DIALOG_VARIANTS}
            onClick={(e) => e.stopPropagation()}
            className="surface-card relative max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl p-6 sm:p-8"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close all certifications"
              className="absolute top-5 right-5 inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--surface-2)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <X className="h-4 w-4" />
            </button>

            <h3
              id="all-certs-title"
              className="text-2xl font-bold tracking-tight text-[var(--text-primary)]"
            >
              All Certifications
            </h3>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Verified cloud, enterprise workflow, and developer credentials.
            </p>

            <div className="mt-6 space-y-3">
              {certificates.map((cert) => (
                <button
                  key={cert.id}
                  type="button"
                  onClick={() => {
                    onClose();
                    onSelectCertificate(cert);
                  }}
                  className="surface-card flex w-full items-center justify-between gap-4 rounded-xl px-5 py-4 text-left transition-colors hover:border-[var(--border-strong)]"
                >
                  <div className="flex items-center gap-4">
                    <CertLogo logoKey={cert.logoKey} className="h-7 w-20 shrink-0" />
                    <div>
                      <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                        {cert.name}
                      </h4>
                      <p className="text-xs text-[var(--text-secondary)]">
                        {cert.issuer}
                      </p>
                    </div>
                  </div>
                  <Award className="h-5 w-5 shrink-0 text-[var(--accent-gold)]" />
                </button>
              ))}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

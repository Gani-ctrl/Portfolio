import { Award, ExternalLink, FileText, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type { CertificateDto } from "@portfolio/shared-types";
import {
  MODAL_BACKDROP_VARIANTS,
  MODAL_DIALOG_VARIANTS,
} from "@/components/animations/MotionPresets";
import { CertLogo } from "@/components/common/CertLogo";
import { useEscapeKey } from "@/hooks/useEscapeKey";

interface CertificateDetailsModalProps {
  certificate: CertificateDto | null;
  onClose: () => void;
}

export function CertificateDetailsModal({
  certificate,
  onClose,
}: CertificateDetailsModalProps) {
  useEscapeKey(Boolean(certificate), onClose);

  return (
    <AnimatePresence>
      {certificate && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cert-modal-title"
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
            className="surface-card relative w-full max-w-lg rounded-2xl p-6 sm:p-8"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close certificate details"
              className="absolute top-5 right-5 inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--surface-2)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-4">
              <CertLogo logoKey={certificate.logoKey} className="h-9 w-24" />
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-2)] px-3 py-1 text-xs font-medium text-[var(--accent-gold)]">
                <Award className="h-3.5 w-3.5" />
                <span>Verified Credential</span>
              </span>
            </div>

            <h3
              id="cert-modal-title"
              className="mt-5 text-xl font-bold tracking-tight text-[var(--text-primary)]"
            >
              {certificate.name}
            </h3>

            <p className="mt-1.5 text-sm font-medium text-[var(--text-secondary)]">
              Issued by {certificate.issuer}
            </p>

            <div className="mt-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)]/70 p-4 text-sm text-[var(--text-secondary)]">
              {certificate.focusTag}
            </div>

            {(certificate.issueDate || certificate.credentialId) && (
              <dl className="mt-5 grid grid-cols-2 gap-4 text-xs">
                {certificate.issueDate && (
                  <div>
                    <dt className="text-[var(--text-muted)]">Issue Date</dt>
                    <dd className="mt-0.5 font-semibold text-[var(--text-primary)]">
                      {certificate.issueDate}
                    </dd>
                  </div>
                )}
                {certificate.credentialId && (
                  <div>
                    <dt className="text-[var(--text-muted)]">Credential ID</dt>
                    <dd className="font-mono-code mt-0.5 font-semibold text-[var(--text-primary)]">
                      {certificate.credentialId}
                    </dd>
                  </div>
                )}
              </dl>
            )}

            {certificate.previewImageUrl && (
              <div className="mt-5 overflow-hidden rounded-xl border border-[var(--border-subtle)]">
                <img
                  src={certificate.previewImageUrl}
                  alt={certificate.name}
                  className="h-auto w-full object-contain"
                />
              </div>
            )}

            <div className="mt-6 flex flex-wrap items-center gap-3">
              {certificate.verifyUrl && (
                <a
                  href={certificate.verifyUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-[var(--accent-gold)] px-4 py-2 text-xs font-semibold text-[var(--text-on-accent)] transition-opacity hover:opacity-90"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>Verify Credential</span>
                </a>
              )}

              {certificate.documentUrl && (
                <a
                  href={certificate.documentUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-full border border-[var(--border-medium)] bg-[var(--surface-2)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)]"
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>View Document</span>
                </a>
              )}

              {!certificate.verifyUrl && !certificate.documentUrl && (
                <p className="text-xs text-[var(--text-muted)]">
                  Verification link and certificate document are intentionally omitted until linked in Supabase certificate-assets.
                </p>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

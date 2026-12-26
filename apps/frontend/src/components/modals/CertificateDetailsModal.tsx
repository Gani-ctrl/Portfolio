import { useEffect, useRef, useState } from "react";
import {
  Award,
  Calendar,
  CalendarCheck2,
  Check,
  Clock,
  Download,
  ExternalLink,
  Hash,
  Loader2,
  X,
} from "lucide-react";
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

function extractCertificateDuration(
  title: string,
  summary: string,
): string | null {
  const combined = `${title} ${summary}`;
  const hoursMatch = /(\d+)\s*[- ]?hours?/i.exec(combined);
  const weeksMatch = /(\d+)\s*[- ]?weeks?/i.exec(combined);
  const monthsMatch = /(\d+)\s*[- ]?months?/i.exec(combined);

  if (hoursMatch && weeksMatch) {
    return `${hoursMatch[1]} Hours (${weeksMatch[1]} Weeks)`;
  }
  if (hoursMatch) {
    return `${hoursMatch[1]} Hours`;
  }
  if (monthsMatch) {
    const count = Number(monthsMatch[1]);
    return `${count} ${count === 1 ? "Month" : "Months"}`;
  }
  if (weeksMatch) {
    return `${weeksMatch[1]} Weeks`;
  }

  const rangeMatch = /\(((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4}\s*[–-]\s*(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4})\)/i.exec(
    summary,
  );
  if (rangeMatch?.[1]) {
    return rangeMatch[1];
  }
  return null;
}

function inferDownloadFilename(certificate: CertificateDto, sourceUrl: string): string {
  const slug = certificate.id
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const cleanUrl = sourceUrl.split("?")[0].toLowerCase();
  if (cleanUrl.endsWith(".pdf")) return `${slug || "certificate"}.pdf`;
  if (cleanUrl.endsWith(".png")) return `${slug || "certificate"}.png`;
  if (cleanUrl.endsWith(".webp")) return `${slug || "certificate"}.webp`;
  return `${slug || "certificate"}.jpg`;
}

export function CertificateDetailsModal({
  certificate,
  onClose,
}: CertificateDetailsModalProps) {
  useEscapeKey(Boolean(certificate), onClose);

  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (!certificate) return;
    const prevActive = document.activeElement as HTMLElement | null;
    closeButtonRef.current?.focus();
    return () => {
      prevActive?.focus?.();
    };
  }, [certificate]);

  const originalUrl = certificate
    ? certificate.documentUrl || certificate.previewImageUrl || certificate.verifyUrl
    : null;
  const downloadableUrl = certificate
    ? certificate.documentUrl || certificate.previewImageUrl
    : null;

  const durationText = certificate
    ? extractCertificateDuration(certificate.name, certificate.focusTag)
    : null;

  const handleDownload = async () => {
    if (!certificate || !downloadableUrl || downloading) return;
    setDownloading(true);
    try {
      const response = await fetch(downloadableUrl);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = inferDownloadFilename(certificate, downloadableUrl);
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
    } catch {
      window.open(downloadableUrl, "_blank", "noopener,noreferrer");
    } finally {
      setDownloading(false);
    }
  };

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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-6"
        >
          <motion.div
            variants={MODAL_DIALOG_VARIANTS}
            onClick={(e) => e.stopPropagation()}
            className="surface-card relative flex max-h-[calc(100dvh-1.5rem)] w-full max-w-[660px] flex-col overflow-hidden rounded-2xl border border-[var(--border-strong)] p-5 shadow-[var(--shadow-elevated)] sm:max-h-[90dvh] sm:p-6"
          >
            {/* Fixed Top-Right Close Button */}
            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label="Close certificate details"
              className="absolute top-4 right-4 z-20 inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-medium)] bg-[var(--surface-2)]/90 text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-gold)] hover:text-[var(--text-primary)] sm:top-5 sm:right-5"
            >
              <X className="h-4 w-4" />
            </button>

            {/* Order 1: Verified Credential Indicator */}
            <div className="shrink-0 pr-12">
              <div className="inline-flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[var(--accent-gold)]/55 bg-[var(--surface-2)]/90 text-[var(--accent-gold)]"
                >
                  <Check className="h-3.5 w-3.5" />
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-gold)]/35 bg-[var(--surface-2)]/80 px-3.5 py-1 text-xs font-medium text-[var(--accent-gold-soft)]">
                  <Award className="h-3.5 w-3.5 text-[var(--accent-gold)]" aria-hidden="true" />
                  <span>Verified Credential</span>
                </span>
              </div>
            </div>

            {/* Scrollable Body (scrolls cleanly only when exceeding viewport height) */}
            <div className="modal-scrollbar-gold mt-4 min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1">
              {/* Order 2: Certificate Title */}
              <h3
                id="cert-modal-title"
                className="text-xl leading-snug font-bold tracking-tight text-[var(--text-primary)] sm:text-[23px]"
              >
                {certificate.name}
              </h3>

              {/* Order 3: Issuing Organization */}
              <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-medium text-[var(--text-secondary)]">
                  Issued by {certificate.issuer}
                </p>
                {certificate.logoKey !== "custom" && certificate.logoKey !== "generic" && (
                  <CertLogo logoKey={certificate.logoKey} className="h-5 w-auto opacity-90" />
                )}
              </div>

              {/* Order 4: Short Certificate Description */}
              {certificate.focusTag && (
                <div className="mt-4 flex items-start gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)]/70 p-3.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                  <CalendarCheck2
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-gold)]"
                    aria-hidden="true"
                  />
                  <p>{certificate.focusTag}</p>
                </div>
              )}

              {/* Order 5: Issue Date & Duration / Credential ID */}
              {(certificate.issueDate || durationText || certificate.credentialId) && (
                <dl className="mt-4 grid grid-cols-1 divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)]/80 bg-[var(--surface-2)]/35 sm:grid-cols-2 sm:divide-x sm:divide-y-0">
                  <div className="flex items-start gap-3 px-4 py-3">
                    <Calendar
                      className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-gold)]"
                      aria-hidden="true"
                    />
                    <div>
                      <dt className="text-xs font-medium text-[var(--text-muted)]">
                        Issue Date
                      </dt>
                      <dd className="mt-0.5 text-sm font-semibold text-[var(--text-primary)]">
                        {certificate.issueDate || "Verified"}
                      </dd>
                    </div>
                  </div>

                  {durationText ? (
                    <div className="flex items-start gap-3 px-4 py-3">
                      <Clock
                        className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-gold)]"
                        aria-hidden="true"
                      />
                      <div>
                        <dt className="text-xs font-medium text-[var(--text-muted)]">
                          Duration
                        </dt>
                        <dd className="mt-0.5 text-sm font-semibold text-[var(--text-primary)]">
                          {durationText}
                        </dd>
                      </div>
                    </div>
                  ) : certificate.credentialId ? (
                    <div className="flex items-start gap-3 px-4 py-3">
                      <Hash
                        className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-gold)]"
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <dt className="text-xs font-medium text-[var(--text-muted)]">
                          Credential ID
                        </dt>
                        <dd className="font-mono-code mt-0.5 truncate text-sm font-semibold text-[var(--text-primary)]">
                          {certificate.credentialId}
                        </dd>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start gap-3 px-4 py-3">
                      <Award
                        className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-gold)]"
                        aria-hidden="true"
                      />
                      <div>
                        <dt className="text-xs font-medium text-[var(--text-muted)]">
                          Issuer
                        </dt>
                        <dd className="mt-0.5 text-sm font-semibold text-[var(--text-primary)]">
                          {certificate.issuer}
                        </dd>
                      </div>
                    </div>
                  )}
                </dl>
              )}

              {/* Order 6: Large Certificate Preview at natural aspect ratio (`object-contain`) */}
              <div className="mt-4 overflow-hidden rounded-xl border border-[var(--border-medium)] bg-[var(--surface-2)]/50 p-2 sm:p-2.5">
                {certificate.previewImageUrl ? (
                  <img
                    src={certificate.previewImageUrl}
                    alt={certificate.name}
                    className="mx-auto max-h-[270px] w-full rounded-lg object-contain sm:max-h-[320px]"
                  />
                ) : (
                  <div className="flex min-h-[210px] flex-col items-center justify-center gap-3 px-4 py-8 text-center">
                    <CertLogo logoKey={certificate.logoKey} className="h-12 w-32 opacity-85" />
                    <p className="max-w-sm text-xs text-[var(--text-muted)]">
                      Certificate image preview has not yet been uploaded to storage for this credential.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Order 7: View Original Certificate & Download Actions */}
            <div className="mt-4 flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
              <div className="flex flex-wrap items-center gap-4">
                {originalUrl ? (
                  <a
                    href={originalUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:text-[var(--accent-gold)] sm:text-sm"
                  >
                    <ExternalLink className="h-4 w-4 text-[var(--accent-gold)]" />
                    <span>View Original Certificate</span>
                  </a>
                ) : (
                  <span className="inline-flex items-center gap-2 text-xs text-[var(--text-muted)]">
                    <ExternalLink className="h-4 w-4" />
                    <span>Original certificate URL not linked</span>
                  </span>
                )}

                {certificate.verifyUrl && certificate.verifyUrl !== originalUrl && (
                  <a
                    href={certificate.verifyUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-gold)] transition-opacity hover:underline"
                  >
                    <span>Verify Online</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>

              {downloadableUrl ? (
                <button
                  type="button"
                  onClick={() => void handleDownload()}
                  disabled={downloading}
                  className="inline-flex items-center gap-2 rounded-full border border-[var(--accent-gold)]/55 bg-[var(--surface-2)]/70 px-5 py-2 text-xs font-semibold text-[var(--accent-gold)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--accent-gold)] hover:bg-[var(--accent-gold)]/12 disabled:opacity-60 sm:text-sm"
                >
                  {downloading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Download className="h-4 w-4" />
                  )}
                  <span>{downloading ? "Downloading..." : "Download"}</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled
                  title="Certificate file not uploaded yet"
                  className="inline-flex cursor-not-allowed items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-2)]/40 px-5 py-2 text-xs font-semibold text-[var(--text-muted)] opacity-60 sm:text-sm"
                >
                  <Download className="h-4 w-4" />
                  <span>Download</span>
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

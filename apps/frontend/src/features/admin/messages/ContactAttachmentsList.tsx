import { useState } from "react";
import { Download, FileText, Loader2, Paperclip } from "lucide-react";
import type { ContactAttachmentDto } from "@portfolio/shared-types";
import { fetchAdminStorageSignedUrl } from "@/services/adminApi";

interface ContactAttachmentsListProps {
  attachments?: ContactAttachmentDto[];
}

function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function ContactAttachmentsList({ attachments }: ContactAttachmentsListProps) {
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!attachments || attachments.length === 0) {
    return null;
  }

  async function handleDownload(attachment: ContactAttachmentDto) {
    if (!attachment.storageBucket || !attachment.storagePath) return;

    setDownloadingId(attachment.id);
    setErrorMessage(null);
    try {
      const signedUrl = await fetchAdminStorageSignedUrl(
        attachment.storageBucket,
        attachment.storagePath,
      );
      window.open(signedUrl, "_blank", "noopener,noreferrer");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : `Failed to load download link for ${attachment.fileName}.`,
      );
    } finally {
      setDownloadingId(null);
    }
  }

  return (
    <div className="space-y-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)]/40 p-3.5">
      <div className="flex items-center gap-2 text-xs font-medium tracking-wide uppercase text-[var(--text-muted)]">
        <Paperclip className="h-3.5 w-3.5 text-[var(--accent-gold)]" aria-hidden="true" />
        <span>Attachments ({attachments.length})</span>
      </div>

      <ul className="space-y-2">
        {attachments.map((attachment) => {
          const isDownloading = downloadingId === attachment.id;
          const canDownload = Boolean(attachment.storageBucket && attachment.storagePath);

          return (
            <li
              key={attachment.id}
              className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-1)]/70 px-3 py-2 text-xs"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <FileText
                  className="h-4 w-4 shrink-0 text-[var(--accent-gold)]"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="truncate font-medium text-[var(--text-primary)]">
                    {attachment.fileName}
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {formatFileSize(attachment.sizeBytes)}
                  </p>
                </div>
              </div>

              {canDownload ? (
                <button
                  type="button"
                  onClick={() => void handleDownload(attachment)}
                  disabled={isDownloading}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-2)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-primary)] transition hover:border-[var(--accent-gold)]/50 hover:text-[var(--accent-gold)] disabled:opacity-60"
                >
                  {isDownloading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>Download</span>
                </button>
              ) : (
                <span className="shrink-0 text-[11px] text-[var(--text-muted)]">
                  Email only
                </span>
              )}
            </li>
          );
        })}
      </ul>

      {errorMessage && (
        <p role="alert" className="text-xs text-[#E56B6F]">
          {errorMessage}
        </p>
      )}
    </div>
  );
}

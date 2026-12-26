import { useId, useState } from "react";
import { FileText, Loader2, Trash2, UploadCloud } from "lucide-react";
import type { AdminStorageUploadResult, StorageBucketId } from "@portfolio/shared-types";
import { uploadAdminFile } from "@/services/adminApi";

interface AdminAssetUploaderProps {
  label: string;
  bucket: StorageBucketId;
  accept: string;
  hint: string;
  visibility?: "public" | "private";
  value?: string | null;
  onUploaded: (result: AdminStorageUploadResult) => void;
  onClear?: () => void;
  isPdf?: boolean;
}

export function AdminAssetUploader({
  label,
  bucket,
  accept,
  hint,
  visibility = "public",
  value,
  onUploaded,
  onClear,
  isPdf = false,
}: AdminAssetUploaderProps) {
  const inputId = useId();
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const processFile = async (file: File | null | undefined) => {
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const result = await uploadAdminFile(bucket, file, visibility);
      onUploaded(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[var(--text-secondary)]">
          {label}
        </span>
        {value && onClear && (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#E56B6F] hover:underline"
          >
            <Trash2 className="h-3 w-3" />
            <span>Remove</span>
          </button>
        )}
      </div>

      <label
        htmlFor={inputId}
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          void processFile(e.dataTransfer.files?.[0]);
        }}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-4 py-5 text-center transition-colors ${
          dragActive
            ? "border-[var(--accent-gold)] bg-[var(--accent-gold)]/10"
            : "border-[var(--border-medium)] bg-[var(--surface-2)]/70 hover:border-[var(--border-strong)]"
        }`}
      >
        <input
          id={inputId}
          type="file"
          accept={accept}
          disabled={uploading}
          className="sr-only"
          onChange={(e) => {
            void processFile(e.target.files?.[0]);
            e.target.value = "";
          }}
        />

        {uploading ? (
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--accent-gold)]">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Validating & uploading...</span>
          </div>
        ) : (
          <>
            <UploadCloud className="h-5 w-5 text-[var(--accent-gold)]" />
            <span className="mt-2 text-xs font-medium text-[var(--text-primary)]">
              Click or drag to upload
            </span>
            <span className="mt-0.5 text-[11px] text-[var(--text-muted)]">
              {hint}
            </span>
          </>
        )}
      </label>

      {value && !isPdf && (
        <div className="flex items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] p-2.5">
          <img
            src={value}
            alt="Uploaded asset preview"
            className="h-12 w-16 rounded-lg bg-[var(--bg-deep-navy)] object-contain"
          />
          <span className="min-w-0 flex-1 truncate font-mono-code text-[11px] text-[var(--text-secondary)]">
            {value}
          </span>
        </div>
      )}

      {value && isPdf && (
        <div className="flex items-center gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3 py-2">
          <FileText className="h-4 w-4 shrink-0 text-[var(--accent-gold)]" />
          <span className="min-w-0 flex-1 truncate font-mono-code text-[11px] text-[var(--text-secondary)]">
            {value}
          </span>
        </div>
      )}

      {error && (
        <p role="alert" className="text-xs text-[#E56B6F]">
          {error}
        </p>
      )}
    </div>
  );
}

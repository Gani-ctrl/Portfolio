import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, FileDown, FileText, Loader2 } from "lucide-react";
import type { AdminResumeDto } from "@portfolio/shared-types";
import { fetchAdminResume, saveAdminResume } from "@/services/adminApi";
import { AdminAssetUploader } from "../components/AdminAssetUploader";

interface AdminResumePageProps {
  onPortfolioChanged: () => Promise<void> | void;
}

export function AdminResumePage({ onPortfolioChanged }: AdminResumePageProps) {
  const [resume, setResume] = useState<AdminResumeDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchAdminResume();
      setResume(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load resume.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleActivateUploadedPdf = async (
    publicUrl: string,
    objectPath: string,
  ) => {
    setSaving(true);
    setError(null);
    setSavedMsg(null);
    try {
      const derivedName =
        objectPath.split("/").pop()?.replace(/^\d+-/, "") ||
        "Dasari_Tirumala_Ganesh_Resume.pdf";
      const updated = await saveAdminResume({
        resumeUrl: publicUrl,
        fileName: derivedName,
      });
      setResume(updated);
      await onPortfolioChanged();
      setSavedMsg(
        `Activated "${updated.fileName}". All public Download Resume buttons now point to this file.`,
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not activate uploaded resume.",
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading || !resume) {
    return (
      <div className="flex h-48 items-center justify-center gap-2 text-xs text-[var(--text-muted)]">
        <Loader2 className="h-4 w-4 animate-spin text-[var(--accent-gold)]" />
        <span>Loading active resume...</span>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
          Resume Management
        </h2>
        <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
          Upload, validate, preview, and switch the active PDF served on the public Resume CTA.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="surface-card space-y-5 rounded-2xl p-5 lg:col-span-5">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)]/80 p-4">
            <div className="flex items-start gap-3">
              <FileText className="mt-0.5 h-6 w-6 shrink-0 text-[var(--accent-gold)]" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-[var(--text-primary)]">
                  {resume.fileName}
                </p>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  {resume.uploadedAt
                    ? `Uploaded ${new Date(resume.uploadedAt).toLocaleString()}`
                    : "Serving verified static baseline PDF"}
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <a
                href={resume.resumeUrl}
                target="_blank"
                rel="noopener noreferrer"
                download={resume.fileName}
                style={{ background: "var(--gradient-accent-btn)" }}
                className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-[var(--text-on-accent)]"
              >
                <FileDown className="h-3.5 w-3.5" />
                <span>Download Current PDF</span>
              </a>
            </div>
          </div>

          <AdminAssetUploader
            label="Upload & Replace Resume PDF"
            bucket="resume-assets"
            accept=".pdf,application/pdf"
            hint="Validates %PDF header + trailer on server (Max 5 MiB)"
            value={resume.resumeUrl}
            isPdf
            onUploaded={(res) => {
              if (res.publicUrl) {
                void handleActivateUploadedPdf(res.publicUrl, res.objectPath);
              }
            }}
          />

          {saving && (
            <p className="text-xs text-[var(--accent-gold)]">
              Updating active public resume reference...
            </p>
          )}
          {error && <p className="text-xs text-[#E56B6F]">{error}</p>}
          {savedMsg && (
            <div className="flex items-start gap-2 rounded-xl border border-[var(--accent-emerald)]/35 bg-[var(--accent-emerald)]/10 p-3 text-xs text-[var(--accent-emerald)]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{savedMsg}</span>
            </div>
          )}
        </div>

        <div className="surface-card overflow-hidden rounded-2xl p-4 lg:col-span-7">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-xs font-semibold tracking-wider text-[var(--text-secondary)] uppercase">
              Active PDF Preview
            </h3>
            <a
              href={resume.resumeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-medium text-[var(--accent-gold)] hover:underline"
            >
              Open in new tab ↗
            </a>
          </div>
          <iframe
            title="Active Resume PDF Preview"
            src={resume.resumeUrl}
            className="h-[520px] w-full rounded-xl border border-[var(--border-subtle)] bg-white"
          />
        </div>
      </div>
    </div>
  );
}

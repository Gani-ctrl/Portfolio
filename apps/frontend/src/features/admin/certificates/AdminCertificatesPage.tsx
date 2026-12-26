import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  Award,
  ExternalLink,
  FileText,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import type { CertificateDto, RoleDto } from "@portfolio/shared-types";
import { CertLogo } from "@/components/common/CertLogo";
import {
  fetchAdminCertificatePdfUrl,
  fetchAdminCertificates,
  fetchAdminRoles,
  removeAdminCertificate,
  saveAdminCertificate,
} from "@/services/adminApi";
import { AdminAssetUploader } from "../components/AdminAssetUploader";
import { AdminConfirmModal } from "../components/AdminConfirmModal";

interface AdminCertificatesPageProps {
  onPortfolioChanged: () => Promise<void> | void;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
}

export function AdminCertificatesPage({
  onPortfolioChanged,
}: AdminCertificatesPageProps) {
  const [certificates, setCertificates] = useState<CertificateDto[]>([]);
  const [roles, setRoles] = useState<RoleDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CertificateDto | null>(null);

  // Form State
  const [idSlug, setIdSlug] = useState("");
  const [name, setName] = useState("");
  const [issuer, setIssuer] = useState("");
  const [logoKey, setLogoKey] = useState("aws");
  const [issueDate, setIssueDate] = useState("");
  const [credentialId, setCredentialId] = useState("");
  const [verifyUrl, setVerifyUrl] = useState("");
  const [previewImageUrl, setPreviewImageUrl] = useState("");
  const [pdfPath, setPdfPath] = useState("");
  const [focusTag, setFocusTag] = useState("");
  const [relatedRoleIds, setRelatedRoleIds] = useState<string[]>([]);
  const [isPublished, setIsPublished] = useState(true);
  const [displayOrder, setDisplayOrder] = useState(1);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [certRes, roleRes] = await Promise.all([
        fetchAdminCertificates(),
        fetchAdminRoles(),
      ]);
      setCertificates(certRes.certificates);
      setRoles(roleRes.roles);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load certificates.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const openCreateModal = () => {
    setEditingSlug(null);
    setIdSlug("");
    setName("");
    setIssuer("");
    setLogoKey("generic");
    setIssueDate("");
    setCredentialId("");
    setVerifyUrl("");
    setPreviewImageUrl("");
    setPdfPath("");
    setFocusTag("");
    setRelatedRoleIds([]);
    setIsPublished(true);
    setDisplayOrder(certificates.length + 1);
    setError(null);
    setModalOpen(true);
  };

  const openEditModal = (cert: CertificateDto) => {
    setEditingSlug(cert.id);
    setIdSlug(cert.id);
    setName(cert.name);
    setIssuer(cert.issuer);
    setLogoKey(cert.logoKey);
    setIssueDate(cert.issueDate ?? "");
    setCredentialId(cert.credentialId ?? "");
    setVerifyUrl(cert.verifyUrl ?? "");
    setPreviewImageUrl(cert.previewImageUrl ?? "");
    setPdfPath(cert.pdfPath ?? "");
    setFocusTag(cert.focusTag);
    setRelatedRoleIds(cert.relatedRoleIds ?? []);
    setIsPublished(cert.isPublished !== false);
    setDisplayOrder(cert.displayOrder ?? 1);
    setError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setFeedback(null);

    try {
      const slug = idSlug.trim() || slugify(name);
      await saveAdminCertificate(
        {
          id: slug,
          name: name.trim(),
          issuer: issuer.trim(),
          logoKey,
          issueDate: issueDate.trim() || null,
          credentialId: credentialId.trim() || null,
          verifyUrl: verifyUrl.trim() || null,
          previewImageUrl: previewImageUrl.trim() || null,
          pdfPath: pdfPath.trim() || null,
          focusTag: focusTag.trim(),
          relatedRoleIds,
          isPublished,
          displayOrder: Number(displayOrder) || 0,
        },
        editingSlug ?? undefined,
      );

      setModalOpen(false);
      await load();
      await onPortfolioChanged();
      setFeedback(`Saved certificate "${name.trim()}" and synced live portfolio.`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save certificate.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleOpenPrivatePdf = async (cert: CertificateDto) => {
    try {
      const url = await fetchAdminCertificatePdfUrl(cert.id);
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No private PDF attached to this certificate.",
      );
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await removeAdminCertificate(deleteTarget.id);
      setDeleteTarget(null);
      await load();
      await onPortfolioChanged();
      setFeedback(`Deleted certificate "${deleteTarget.name}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
            Certificates
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            Manage verified credentials, public previews, and private original certificate PDFs.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          style={{ background: "var(--gradient-accent-btn)" }}
          className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-[var(--text-on-accent)] shadow-[var(--shadow-card)]"
        >
          <Plus className="h-4 w-4" />
          <span>Add Certificate</span>
        </button>
      </div>

      {feedback && (
        <div className="rounded-xl border border-[var(--accent-emerald)]/35 bg-[var(--accent-emerald)]/10 px-4 py-2.5 text-xs text-[var(--accent-emerald)]">
          {feedback}
        </div>
      )}
      {error && !modalOpen && (
        <div className="rounded-xl border border-[#E56B6F]/35 bg-[#E56B6F]/10 px-4 py-2.5 text-xs text-[#E56B6F]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex h-48 items-center justify-center gap-2 text-xs text-[var(--text-muted)]">
          <Loader2 className="h-4 w-4 animate-spin text-[var(--accent-gold)]" />
          <span>Loading certificates...</span>
        </div>
      ) : (
        <div className="space-y-3">
          {certificates.map((cert) => (
            <div
              key={cert.id}
              className="surface-card flex flex-wrap items-center justify-between gap-4 rounded-2xl p-4 sm:px-5"
            >
              <div className="flex min-w-0 flex-1 items-center gap-4">
                <div className="flex w-20 shrink-0 items-center justify-center">
                  {cert.logoKey === "aws" ||
                  cert.logoKey === "servicenow" ||
                  cert.logoKey === "salesforce" ? (
                    <CertLogo logoKey={cert.logoKey} className="h-8 w-full" />
                  ) : (
                    <Award className="h-6 w-6 text-[var(--accent-gold)]" />
                  )}
                </div>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-bold text-[var(--text-primary)]">
                      {cert.name}
                    </h3>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        cert.isPublished !== false
                          ? "bg-[var(--accent-emerald)]/15 text-[var(--accent-emerald)]"
                          : "bg-[var(--surface-3)] text-[var(--text-muted)]"
                      }`}
                    >
                      {cert.isPublished !== false ? "Published" : "Draft"}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                    {cert.issuer}
                    {cert.issueDate ? ` • Issued ${cert.issueDate}` : ""}
                    {cert.credentialId ? ` • ID ${cert.credentialId}` : ""}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {cert.hasPrivatePdf && (
                  <button
                    type="button"
                    onClick={() => void handleOpenPrivatePdf(cert)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-2)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--accent-cyan)] hover:border-[var(--border-strong)]"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    <span>Private PDF</span>
                  </button>
                )}
                {cert.verifyUrl && (
                  <a
                    href={cert.verifyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Verify ${cert.name}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--accent-gold)]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => openEditModal(cert)}
                  aria-label={`Edit ${cert.name}`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--accent-gold)]"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(cert)}
                  aria-label={`Delete ${cert.name}`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[#E56B6F] hover:bg-[#E56B6F]/10"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Certificate Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="surface-card relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl p-6 sm:p-8"
          >
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              aria-label="Close certificate dialog"
              className="absolute top-5 right-5 inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--surface-2)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <X className="h-4 w-4" />
            </button>

            <h3 className="text-lg font-bold text-[var(--text-primary)]">
              {editingSlug ? `Edit Certificate` : "Add Certificate"}
            </h3>

            <form onSubmit={(e) => void handleSave(e)} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                    Certificate Name *
                  </label>
                  <input
                    required
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (!editingSlug) setIdSlug(slugify(e.target.value));
                    }}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                    Slug *
                  </label>
                  <input
                    required
                    value={idSlug}
                    onChange={(e) => setIdSlug(slugify(e.target.value))}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3.5 py-2 font-mono-code text-xs text-[var(--text-primary)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                    Issuing Organization *
                  </label>
                  <input
                    required
                    value={issuer}
                    onChange={(e) => setIssuer(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                    Issuer Brand Logo
                  </label>
                  <select
                    value={logoKey}
                    onChange={(e) => setLogoKey(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
                  >
                    <option value="aws">AWS</option>
                    <option value="servicenow">ServiceNow</option>
                    <option value="salesforce">Salesforce</option>
                    <option value="generic">Generic / Custom</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                    Display Order
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={displayOrder}
                    onChange={(e) => setDisplayOrder(Number(e.target.value))}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                    Issue Date (YYYY-MM-DD)
                  </label>
                  <input
                    type="date"
                    value={issueDate}
                    onChange={(e) => setIssueDate(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                    Credential ID
                  </label>
                  <input
                    value={credentialId}
                    onChange={(e) => setCredentialId(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3.5 py-2 font-mono-code text-xs text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                    Verification URL
                  </label>
                  <input
                    value={verifyUrl}
                    onChange={(e) => setVerifyUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  Focus Summary
                </label>
                <input
                  value={focusTag}
                  onChange={(e) => setFocusTag(e.target.value)}
                  placeholder="Cloud Fundamentals & Architecture"
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <AdminAssetUploader
                  label="Certificate Image (Private Storage + Signed Preview)"
                  bucket="certificate-assets"
                  visibility="private"
                  accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                  hint="PNG, JPG, WebP stored securely in certificate-assets"
                  value={previewImageUrl}
                  onUploaded={(res) => {
                    if (res.publicUrl) {
                      setPreviewImageUrl(res.publicUrl);
                    } else if (res.objectPath) {
                      setPreviewImageUrl(res.objectPath);
                    }
                  }}
                  onClear={() => setPreviewImageUrl("")}
                />

                <AdminAssetUploader
                  label="Private Original Certificate PDF"
                  bucket="certificate-assets"
                  visibility="private"
                  accept=".pdf,application/pdf"
                  hint="PDF stored privately (signed URL access only)"
                  value={pdfPath}
                  isPdf
                  onUploaded={(res) => setPdfPath(res.objectPath)}
                  onClear={() => setPdfPath("")}
                />
              </div>

              <div>
                <p className="mb-2 text-xs font-medium text-[var(--text-secondary)]">
                  Related Roles ({relatedRoleIds.length})
                </p>
                <div className="flex flex-wrap gap-2">
                  {roles.map((r) => {
                    const checked = relatedRoleIds.includes(r.id);
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() =>
                          setRelatedRoleIds((prev) =>
                            checked
                              ? prev.filter((id) => id !== r.id)
                              : [...prev, r.id],
                          )
                        }
                        className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                          checked
                            ? "bg-[var(--accent-gold)] text-[var(--text-on-accent)]"
                            : "border border-[var(--border-subtle)] bg-[var(--surface-2)] text-[var(--text-secondary)]"
                        }`}
                      >
                        {r.shortTitle}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs font-medium text-[var(--text-primary)]">
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                  className="accent-[var(--accent-gold)]"
                />
                <span>Published (visible on public portfolio)</span>
              </label>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-[#E56B6F]/35 bg-[#E56B6F]/10 px-3.5 py-2.5 text-xs text-[#E56B6F]"
                >
                  {error}
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-xs font-semibold text-[var(--text-secondary)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  style={{ background: "var(--gradient-accent-btn)" }}
                  className="rounded-xl px-5 py-2 text-xs font-semibold text-[var(--text-on-accent)] disabled:opacity-60"
                >
                  {saving ? "Saving..." : "Save Certificate"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <AdminConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Certificate"
        description={
          deleteTarget
            ? `Permanently delete "${deleteTarget.name}" from your portfolio?`
            : ""
        }
        busy={saving}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleDelete()}
      />
    </div>
  );
}

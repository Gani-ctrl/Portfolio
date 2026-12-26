import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import type {
  RoleDto,
  TechCategoryDto,
  TechCategorySlug,
  TechItemDto,
} from "@portfolio/shared-types";
import { TechLogo } from "@/components/common/TechLogo";
import {
  fetchAdminRoles,
  fetchAdminTechnologies,
  removeAdminTechnology,
  saveAdminTechnology,
} from "@/services/adminApi";
import { AdminAssetUploader } from "../components/AdminAssetUploader";
import { AdminConfirmModal } from "../components/AdminConfirmModal";

interface AdminTechStackPageProps {
  onPortfolioChanged: () => Promise<void> | void;
}

const BUILTIN_ICON_KEYS = [
  "react",
  "nextjs",
  "typescript",
  "javascript",
  "tailwindcss",
  "shadcn",
  "html5",
  "css3",
  "nodejs",
  "expressjs",
  "nestjs",
  "python",
  "fastapi",
  "rest-apis",
  "postgresql",
  "mongodb",
  "prisma",
  "redis",
  "pytorch",
  "huggingface",
  "transformers",
  "tinybert",
  "aws",
  "cloudflare-r2",
  "neon",
  "upstash",
  "git",
  "github",
  "postman",
  "figma",
  "gsap",
  "motion",
  "rive",
  "lottie",
];

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
}

export function AdminTechStackPage({
  onPortfolioChanged,
}: AdminTechStackPageProps) {
  const [categories, setCategories] = useState<TechCategoryDto[]>([]);
  const [roles, setRoles] = useState<RoleDto[]>([]);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({
    frontend: true,
    backend: true,
    database: true,
    "ai-ml": true,
    "cloud-tools": true,
    design: true,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TechItemDto | null>(null);

  // Form
  const [idSlug, setIdSlug] = useState("");
  const [categoryId, setCategoryId] = useState<TechCategorySlug>("frontend");
  const [name, setName] = useState("");
  const [iconKey, setIconKey] = useState("react");
  const [logoUrl, setLogoUrl] = useState("");
  const [brandColor, setBrandColor] = useState("");
  const [displayOrder, setDisplayOrder] = useState(1);
  const [isPublished, setIsPublished] = useState(true);
  const [relatedRoleIds, setRelatedRoleIds] = useState<string[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [techRes, roleRes] = await Promise.all([
        fetchAdminTechnologies(),
        fetchAdminRoles(),
      ]);
      setCategories(techRes.categories);
      setRoles(roleRes.roles);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load technologies.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const openCreateModal = (defaultCat: TechCategorySlug = "frontend") => {
    setEditingSlug(null);
    setCategoryId(defaultCat);
    setIdSlug("");
    setName("");
    setIconKey("react");
    setLogoUrl("");
    setBrandColor("");
    const cat = categories.find((c) => c.id === defaultCat);
    setDisplayOrder((cat?.items.length ?? 0) + 1);
    setIsPublished(true);
    setRelatedRoleIds([]);
    setError(null);
    setModalOpen(true);
  };

  const openEditModal = (item: TechItemDto, catId: TechCategorySlug) => {
    setEditingSlug(item.id);
    setCategoryId(catId);
    setIdSlug(item.id);
    setName(item.name);
    setIconKey(item.iconKey);
    setLogoUrl(item.logoUrl ?? "");
    setBrandColor(item.brandColor ?? "");
    setDisplayOrder(item.displayOrder ?? 1);
    setIsPublished(item.isPublished !== false);
    setRelatedRoleIds(item.relatedRoleIds ?? []);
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
      await saveAdminTechnology(
        {
          id: slug,
          categoryId,
          name: name.trim(),
          iconKey: iconKey.trim() || slug,
          logoUrl: logoUrl.trim() || null,
          brandColor: brandColor.trim() || null,
          displayOrder: Number(displayOrder) || 0,
          isPublished,
          relatedRoleIds,
        },
        editingSlug ?? undefined,
      );
      setModalOpen(false);
      await load();
      await onPortfolioChanged();
      setFeedback(`Saved "${name.trim()}" and updated public Tech Stack.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save technology.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleItem = async (item: TechItemDto, catId: TechCategorySlug) => {
    setSaving(true);
    try {
      await saveAdminTechnology(
        {
          id: item.id,
          categoryId: catId,
          name: item.name,
          iconKey: item.iconKey,
          logoUrl: item.logoUrl ?? null,
          brandColor: item.brandColor ?? null,
          displayOrder: item.displayOrder ?? 1,
          isPublished: item.isPublished === false,
          relatedRoleIds: item.relatedRoleIds ?? [],
        },
        item.id,
      );
      await load();
      await onPortfolioChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to toggle technology.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await removeAdminTechnology(deleteTarget.id);
      setDeleteTarget(null);
      await load();
      await onPortfolioChanged();
      setFeedback(`Deleted technology "${deleteTarget.name}".`);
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
            Tech Stack
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            Manage categorized technologies, transparent SVGs or uploaded logos, and role mappings.
          </p>
        </div>

        <button
          type="button"
          onClick={() => openCreateModal("frontend")}
          style={{ background: "var(--gradient-accent-btn)" }}
          className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-[var(--text-on-accent)] shadow-[var(--shadow-card)]"
        >
          <Plus className="h-4 w-4" />
          <span>Add Technology</span>
        </button>
      </div>

      {feedback && (
        <div className="rounded-xl border border-[var(--accent-emerald)]/35 bg-[var(--accent-emerald)]/10 px-4 py-2.5 text-xs text-[var(--accent-emerald)]">
          {feedback}
        </div>
      )}

      {loading ? (
        <div className="flex h-48 items-center justify-center gap-2 text-xs text-[var(--text-muted)]">
          <Loader2 className="h-4 w-4 animate-spin text-[var(--accent-gold)]" />
          <span>Loading tech categories...</span>
        </div>
      ) : (
        <div className="space-y-3">
          {categories.map((cat) => {
            const isOpen = expanded[cat.id] !== false;
            return (
              <div key={cat.id} className="surface-card rounded-2xl p-4 sm:px-5">
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setExpanded((prev) => ({ ...prev, [cat.id]: !isOpen }))
                    }
                    className="flex flex-1 items-center gap-2.5 text-left"
                  >
                    {isOpen ? (
                      <ChevronDown className="h-4 w-4 text-[var(--accent-gold)]" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-[var(--text-muted)]" />
                    )}
                    <h3 className="text-sm font-bold text-[var(--text-primary)]">
                      {cat.label} ({cat.items.length})
                    </h3>
                  </button>

                  <button
                    type="button"
                    onClick={() => openCreateModal(cat.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2.5 py-1 text-[11px] font-semibold text-[var(--accent-gold)] hover:border-[var(--border-strong)]"
                  >
                    <Plus className="h-3 w-3" />
                    <span>Add</span>
                  </button>
                </div>

                {isOpen && (
                  <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                    {cat.items.map((item) => {
                      const enabled = item.isPublished !== false;
                      return (
                        <div
                          key={item.id}
                          className={`flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)]/60 px-3 py-2.5 ${
                            enabled ? "" : "opacity-55"
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            {item.logoUrl ? (
                              <img
                                src={item.logoUrl}
                                alt=""
                                className="h-6 w-6 shrink-0 object-contain"
                              />
                            ) : (
                              <TechLogo
                                iconKey={item.iconKey}
                                className="h-6 w-6 shrink-0"
                              />
                            )}
                            <div className="min-w-0">
                              <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                                {item.name}
                              </p>
                              <p className="truncate text-[10px] text-[var(--text-muted)]">
                                Roles: {item.relatedRoleIds?.length ?? 0}
                              </p>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              onClick={() => void handleToggleItem(item, cat.id)}
                              aria-label={enabled ? `Disable ${item.name}` : `Enable ${item.name}`}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-secondary)] hover:text-[var(--accent-gold)]"
                            >
                              {enabled ? (
                                <Eye className="h-3.5 w-3.5" />
                              ) : (
                                <EyeOff className="h-3.5 w-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditModal(item, cat.id)}
                              aria-label={`Edit ${item.name}`}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-secondary)] hover:text-[var(--accent-gold)]"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(item)}
                              aria-label={`Delete ${item.name}`}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#E56B6F] hover:bg-[#E56B6F]/10"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Tech Modal */}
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
              aria-label="Close technology dialog"
              className="absolute top-5 right-5 inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--surface-2)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <X className="h-4 w-4" />
            </button>

            <h3 className="text-lg font-bold text-[var(--text-primary)]">
              {editingSlug ? `Edit Technology — ${name}` : "Add Technology"}
            </h3>

            <form onSubmit={(e) => void handleSave(e)} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                    Technology Name *
                  </label>
                  <input
                    required
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (!editingSlug) {
                        const s = slugify(e.target.value);
                        setIdSlug(s);
                      }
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
                    Category
                  </label>
                  <select
                    value={categoryId}
                    onChange={(e) =>
                      setCategoryId(e.target.value as TechCategorySlug)
                    }
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
                  >
                    <option value="frontend">Frontend</option>
                    <option value="backend">Backend</option>
                    <option value="database">Database</option>
                    <option value="ai-ml">AI & Machine Learning</option>
                    <option value="cloud-tools">Cloud & DevTools</option>
                    <option value="design">Design & Creative Tools</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                    Built-in Logo Asset
                  </label>
                  <select
                    value={iconKey}
                    onChange={(e) => setIconKey(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
                  >
                    {BUILTIN_ICON_KEYS.map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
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

              <AdminAssetUploader
                label="Or Upload Custom Transparent Logo (SVG / PNG / WebP)"
                bucket="portfolio-assets"
                accept=".svg,.png,.jpg,.jpeg,.webp,image/svg+xml,image/png,image/jpeg,image/webp"
                hint="Overrides built-in icon if uploaded — keep transparent background"
                value={logoUrl}
                onUploaded={(res) => {
                  if (res.publicUrl) setLogoUrl(res.publicUrl);
                }}
                onClear={() => setLogoUrl("")}
              />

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
                <span>Enabled (visible on public Tech Stack)</span>
              </label>

              {error && <p className="text-xs text-[#E56B6F]">{error}</p>}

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
                  {saving ? "Saving..." : "Save Technology"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <AdminConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Technology"
        description={
          deleteTarget
            ? `Delete "${deleteTarget.name}" from Tech Stack and detach its role mappings?`
            : ""
        }
        busy={saving}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleDelete()}
      />
    </div>
  );
}

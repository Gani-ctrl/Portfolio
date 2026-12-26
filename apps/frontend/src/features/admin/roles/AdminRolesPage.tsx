import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  ArrowDown,
  ArrowUp,
  Code2,
  Cpu,
  ExternalLink,
  Eye,
  EyeOff,
  Laptop,
  Loader2,
  Palette,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import type {
  CertificateDto,
  ProjectDto,
  RoleDto,
  RoleExternalLink,
  TechCategoryDto,
} from "@portfolio/shared-types";
import {
  fetchAdminCertificates,
  fetchAdminProjects,
  fetchAdminRoles,
  fetchAdminTechnologies,
  removeAdminRole,
  saveAdminRole,
} from "@/services/adminApi";
import { AdminAssetUploader } from "../components/AdminAssetUploader";
import { AdminConfirmModal } from "../components/AdminConfirmModal";

interface AdminRolesPageProps {
  onPortfolioChanged: () => Promise<void> | void;
}

const ROLE_ICONS = {
  palette: Palette,
  code: Code2,
  laptop: Laptop,
  cpu: Cpu,
};

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
}

export function AdminRolesPage({ onPortfolioChanged }: AdminRolesPageProps) {
  const [roles, setRoles] = useState<RoleDto[]>([]);
  const [projects, setProjects] = useState<ProjectDto[]>([]);
  const [certificates, setCertificates] = useState<CertificateDto[]>([]);
  const [techCategories, setTechCategories] = useState<TechCategoryDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<RoleDto | null>(null);

  // Form state
  const [idSlug, setIdSlug] = useState("");
  const [title, setTitle] = useState("");
  const [shortTitle, setShortTitle] = useState("");
  const [tagline, setTagline] = useState("");
  const [icon, setIcon] = useState<RoleDto["icon"]>("code");
  const [imageUrl, setImageUrl] = useState("");
  const [overview, setOverview] = useState("");
  const [isPublished, setIsPublished] = useState(true);
  const [displayOrder, setDisplayOrder] = useState(1);
  const [skillsInput, setSkillsInput] = useState("");
  const [selectedTechIds, setSelectedTechIds] = useState<string[]>([]);
  const [selectedProjectIds, setSelectedProjectIds] = useState<string[]>([]);
  const [selectedCertIds, setSelectedCertIds] = useState<string[]>([]);
  const [externalLinks, setExternalLinks] = useState<RoleExternalLink[]>([]);

  // New external link draft
  const [extType, setExtType] = useState<RoleExternalLink["type"]>("figma");
  const [extTitle, setExtTitle] = useState("");
  const [extUrl, setExtUrl] = useState("");
  const [extDesc, setExtDesc] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [rolesRes, projRes, certRes, techRes] = await Promise.all([
        fetchAdminRoles(),
        fetchAdminProjects(),
        fetchAdminCertificates(),
        fetchAdminTechnologies(),
      ]);
      setRoles(rolesRes.roles);
      setProjects(projRes.projects);
      setCertificates(certRes.certificates);
      setTechCategories(techRes.categories);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load roles.");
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
    setTitle("");
    setShortTitle("");
    setTagline("");
    setIcon("code");
    setImageUrl("");
    setOverview("");
    setIsPublished(true);
    setDisplayOrder(roles.length + 1);
    setSkillsInput("");
    setSelectedTechIds([]);
    setSelectedProjectIds([]);
    setSelectedCertIds([]);
    setExternalLinks([]);
    setError(null);
    setModalOpen(true);
  };

  const openEditModal = (role: RoleDto) => {
    setEditingSlug(role.id);
    setIdSlug(role.id);
    setTitle(role.title);
    setShortTitle(role.shortTitle);
    setTagline(role.tagline ?? "");
    setIcon(role.icon);
    setImageUrl(role.imageUrl ?? "");
    setOverview(role.overview);
    setIsPublished(role.isPublished !== false);
    setDisplayOrder(role.displayOrder ?? 1);
    setSkillsInput(role.skills.join(", "));
    setSelectedTechIds(role.assignedTechnologyIds ?? []);
    setSelectedProjectIds(role.assignedProjectIds ?? []);
    setSelectedCertIds(role.assignedCertificateIds ?? []);
    setExternalLinks(role.externalLinks ?? []);
    setError(null);
    setModalOpen(true);
  };

  const toggleItem = (list: string[], value: string): string[] =>
    list.includes(value) ? list.filter((i) => i !== value) : [...list, value];

  const handleSave = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      const resolvedSlug = idSlug.trim() || slugify(title);
      const skills = skillsInput
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      await saveAdminRole(
        {
          id: resolvedSlug,
          title: title.trim(),
          shortTitle: (shortTitle || title).trim(),
          tagline: tagline.trim(),
          icon,
          imageUrl: imageUrl.trim() || null,
          overview: overview.trim(),
          isPublished,
          displayOrder: Number(displayOrder) || 0,
          skills,
          assignedTechnologyIds: selectedTechIds,
          assignedProjectIds: selectedProjectIds,
          assignedCertificateIds: selectedCertIds,
          externalLinks,
        },
        editingSlug ?? undefined,
      );

      setModalOpen(false);
      await load();
      await onPortfolioChanged();
      setFeedback(`Saved role "${title.trim()}" and synced public portfolio.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save role.");
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublished = async (role: RoleDto) => {
    setSaving(true);
    try {
      await saveAdminRole(
        {
          id: role.id,
          title: role.title,
          shortTitle: role.shortTitle,
          tagline: role.tagline ?? "",
          icon: role.icon,
          imageUrl: role.imageUrl ?? null,
          overview: role.overview,
          isPublished: role.isPublished === false,
          displayOrder: role.displayOrder ?? 1,
          skills: role.skills,
          assignedTechnologyIds: role.assignedTechnologyIds ?? [],
          assignedProjectIds: role.assignedProjectIds ?? [],
          assignedCertificateIds: role.assignedCertificateIds ?? [],
          externalLinks: role.externalLinks ?? [],
        },
        role.id,
      );
      await load();
      await onPortfolioChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update role visibility.");
    } finally {
      setSaving(false);
    }
  };

  const handleMoveOrder = async (index: number, delta: -1 | 1) => {
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= roles.length) return;
    const current = roles[index];
    const swapWith = roles[targetIdx];
    setSaving(true);
    try {
      await Promise.all([
        saveAdminRole(
          {
            id: current.id,
            title: current.title,
            shortTitle: current.shortTitle,
            tagline: current.tagline ?? "",
            icon: current.icon,
            imageUrl: current.imageUrl ?? null,
            overview: current.overview,
            isPublished: current.isPublished !== false,
            displayOrder: targetIdx + 1,
            skills: current.skills,
            assignedTechnologyIds: current.assignedTechnologyIds ?? [],
            assignedProjectIds: current.assignedProjectIds ?? [],
            assignedCertificateIds: current.assignedCertificateIds ?? [],
            externalLinks: current.externalLinks ?? [],
          },
          current.id,
        ),
        saveAdminRole(
          {
            id: swapWith.id,
            title: swapWith.title,
            shortTitle: swapWith.shortTitle,
            tagline: swapWith.tagline ?? "",
            icon: swapWith.icon,
            imageUrl: swapWith.imageUrl ?? null,
            overview: swapWith.overview,
            isPublished: swapWith.isPublished !== false,
            displayOrder: index + 1,
            skills: swapWith.skills,
            assignedTechnologyIds: swapWith.assignedTechnologyIds ?? [],
            assignedProjectIds: swapWith.assignedProjectIds ?? [],
            assignedCertificateIds: swapWith.assignedCertificateIds ?? [],
            externalLinks: swapWith.externalLinks ?? [],
          },
          swapWith.id,
        ),
      ]);
      await load();
      await onPortfolioChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reorder roles.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await removeAdminRole(deleteTarget.id);
      setDeleteTarget(null);
      await load();
      await onPortfolioChanged();
      setFeedback(`Deleted role "${deleteTarget.title}". Shared projects & certificates remain intact.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete role.");
    } finally {
      setSaving(false);
    }
  };

  const addExternalLink = () => {
    if (!extTitle.trim() || !extUrl.trim()) return;
    setExternalLinks((prev) => [
      ...prev,
      {
        id: `link-${Date.now()}`,
        type: extType,
        title: extTitle.trim(),
        url: extUrl.trim(),
        description: extDesc.trim(),
      },
    ]);
    setExtTitle("");
    setExtUrl("");
    setExtDesc("");
  };

  const allTechItems = techCategories.flatMap((cat) => cat.items);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
            My Roles
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            Manage independent role tracks, skills, assigned projects/certificates, and work files.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          style={{ background: "var(--gradient-accent-btn)" }}
          className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-[var(--text-on-accent)] shadow-[var(--shadow-card)]"
        >
          <Plus className="h-4 w-4" />
          <span>Add Role</span>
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
          <span>Loading roles...</span>
        </div>
      ) : (
        <div className="space-y-3">
          {roles.map((role, index) => {
            const Icon = ROLE_ICONS[role.icon] ?? Code2;
            const enabled = role.isPublished !== false;
            return (
              <div
                key={role.id}
                className="surface-card flex flex-wrap items-center justify-between gap-4 rounded-2xl p-4 sm:px-5"
              >
                <div className="flex min-w-0 flex-1 items-center gap-4">
                  {role.imageUrl ? (
                    <img
                      src={role.imageUrl}
                      alt={`${role.title} preview`}
                      className="h-10 w-14 shrink-0 object-contain"
                    />
                  ) : (
                    <Icon className="h-6 w-6 shrink-0 text-[var(--accent-gold)]" />
                  )}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold text-[var(--text-primary)]">
                        {role.title}
                      </h3>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          enabled
                            ? "bg-[var(--accent-emerald)]/15 text-[var(--accent-emerald)]"
                            : "bg-[var(--surface-3)] text-[var(--text-muted)]"
                        }`}
                      >
                        {enabled ? "Published" : "Disabled"}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[var(--text-secondary)]">
                      {role.assignedProjectIds?.length ?? 0} Projects •{" "}
                      {role.skills.length} Skills •{" "}
                      {role.assignedCertificateIds?.length ?? 0} Certificates •{" "}
                      {role.assignedTechnologyIds?.length ?? role.tools.length} Technologies
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={index === 0 || saving}
                    onClick={() => void handleMoveOrder(index, -1)}
                    aria-label={`Move ${role.title} up`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-35"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={index === roles.length - 1 || saving}
                    onClick={() => void handleMoveOrder(index, 1)}
                    aria-label={`Move ${role.title} down`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-35"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleTogglePublished(role)}
                    aria-label={enabled ? `Disable ${role.title}` : `Enable ${role.title}`}
                    title={enabled ? "Disable on public site" : "Publish on public site"}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--accent-gold)]"
                  >
                    {enabled ? (
                      <Eye className="h-3.5 w-3.5" />
                    ) : (
                      <EyeOff className="h-3.5 w-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditModal(role)}
                    aria-label={`Edit ${role.title}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--accent-gold)]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(role)}
                    aria-label={`Delete ${role.title}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[#E56B6F] hover:bg-[#E56B6F]/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Role Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="surface-card relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl p-6 sm:p-8"
          >
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              aria-label="Close role dialog"
              className="absolute top-5 right-5 inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--surface-2)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <X className="h-4 w-4" />
            </button>

            <h3 className="text-lg font-bold text-[var(--text-primary)]">
              {editingSlug ? `Edit Role — ${title}` : "Add New Role"}
            </h3>

            <form onSubmit={(e) => void handleSave(e)} className="mt-5 space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                    Role Title
                  </label>
                  <input
                    required
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      if (!editingSlug) {
                        setIdSlug(slugify(e.target.value));
                        if (!shortTitle) setShortTitle(e.target.value);
                      }
                    }}
                    placeholder="e.g., Full Stack Developer"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                    Slug
                  </label>
                  <input
                    required
                    value={idSlug}
                    onChange={(e) => setIdSlug(slugify(e.target.value))}
                    placeholder="full-stack-developer"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3.5 py-2 font-mono-code text-xs text-[var(--text-primary)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                    Tab Short Title
                  </label>
                  <input
                    required
                    value={shortTitle}
                    onChange={(e) => setShortTitle(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                    Icon & Illustration
                  </label>
                  <select
                    value={icon}
                    onChange={(e) => setIcon(e.target.value as RoleDto["icon"])}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
                  >
                    <option value="palette">UI/UX (Design Frame)</option>
                    <option value="code">Full Stack (Code Layers)</option>
                    <option value="laptop">Software Dev (Architecture)</option>
                    <option value="cpu">AI Engineer (Neural Core)</option>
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
                label="Role Illustration Image"
                bucket="portfolio-assets"
                accept=".png,.jpg,.jpeg,.webp,.svg,image/png,image/jpeg,image/webp,image/svg+xml"
                hint="Transparent PNG or WebP recommended (Max 8 MiB) — previous image removed after save"
                value={imageUrl}
                onUploaded={(res) => {
                  if (res.publicUrl) setImageUrl(res.publicUrl);
                }}
                onClear={() => setImageUrl("")}
              />

              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  Role Overview Description
                </label>
                <textarea
                  rows={3}
                  required
                  value={overview}
                  onChange={(e) => setOverview(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  Role Skills (comma-separated)
                </label>
                <input
                  value={skillsInput}
                  onChange={(e) => setSkillsInput(e.target.value)}
                  placeholder="Figma, UI Design, UX Research, Design Systems"
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
                />
              </div>

              {/* Technologies Multi-select */}
              <div>
                <p className="mb-2 text-xs font-medium text-[var(--text-secondary)]">
                  Assigned Technologies ({selectedTechIds.length})
                </p>
                <div className="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)]/60 p-3">
                  {allTechItems.map((tech) => {
                    const checked = selectedTechIds.includes(tech.id);
                    return (
                      <button
                        key={tech.id}
                        type="button"
                        onClick={() =>
                          setSelectedTechIds((prev) => toggleItem(prev, tech.id))
                        }
                        className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                          checked
                            ? "bg-[var(--accent-gold)] text-[var(--text-on-accent)]"
                            : "bg-[var(--surface-3)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        {tech.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Projects & Certificates Checkboxes */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <p className="mb-2 text-xs font-medium text-[var(--text-secondary)]">
                    Assigned Projects ({selectedProjectIds.length})
                  </p>
                  <div className="max-h-40 space-y-1.5 overflow-y-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)]/60 p-3">
                    {projects.map((p) => (
                      <label
                        key={p.id}
                        className="flex cursor-pointer items-center gap-2 text-xs text-[var(--text-primary)]"
                      >
                        <input
                          type="checkbox"
                          checked={selectedProjectIds.includes(p.id)}
                          onChange={() =>
                            setSelectedProjectIds((prev) => toggleItem(prev, p.id))
                          }
                          className="accent-[var(--accent-gold)]"
                        />
                        <span className="truncate">{p.title}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-xs font-medium text-[var(--text-secondary)]">
                    Assigned Certificates ({selectedCertIds.length})
                  </p>
                  <div className="max-h-40 space-y-1.5 overflow-y-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)]/60 p-3">
                    {certificates.map((c) => (
                      <label
                        key={c.id}
                        className="flex cursor-pointer items-center gap-2 text-xs text-[var(--text-primary)]"
                      >
                        <input
                          type="checkbox"
                          checked={selectedCertIds.includes(c.id)}
                          onChange={() =>
                            setSelectedCertIds((prev) => toggleItem(prev, c.id))
                          }
                          className="accent-[var(--accent-gold)]"
                        />
                        <span className="truncate">{c.name}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              {/* Additional Role External Links / Documents */}
              <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-2)]/40 p-4">
                <p className="text-xs font-semibold text-[var(--text-primary)]">
                  Role Work Files & External Links ({externalLinks.length})
                </p>

                {externalLinks.map((link) => (
                  <div
                    key={link.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)] px-3 py-2 text-xs"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[var(--accent-gold)]" />
                      <span className="font-mono-code text-[10px] uppercase text-[var(--accent-cyan)]">
                        {link.type}
                      </span>
                      <span className="truncate font-semibold text-[var(--text-primary)]">
                        {link.title}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setExternalLinks((prev) =>
                          prev.filter((item) => item.id !== link.id),
                        )
                      }
                      className="text-[#E56B6F] hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                ))}

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                  <select
                    value={extType}
                    onChange={(e) =>
                      setExtType(e.target.value as RoleExternalLink["type"])
                    }
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-1)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] sm:col-span-3"
                  >
                    <option value="figma">Figma</option>
                    <option value="github">GitHub</option>
                    <option value="pdf">PDF Document</option>
                    <option value="external-link">External Link</option>
                  </select>
                  <input
                    value={extTitle}
                    onChange={(e) => setExtTitle(e.target.value)}
                    placeholder="Title (e.g., Design Case Study)"
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-1)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] sm:col-span-4"
                  />
                  <input
                    value={extUrl}
                    onChange={(e) => setExtUrl(e.target.value)}
                    placeholder="https://..."
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-1)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] sm:col-span-3"
                  />
                  <button
                    type="button"
                    onClick={addExternalLink}
                    className="rounded-lg border border-[var(--border-strong)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-gold)] sm:col-span-2"
                  >
                    Attach
                  </button>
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
                  {saving ? "Saving..." : "Save Role"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <AdminConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Role"
        description={
          deleteTarget
            ? `Delete "${deleteTarget.title}"? All linked projects, certificates, and shared technologies will remain safely intact.`
            : ""
        }
        busy={saving}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleDelete()}
      />
    </div>
  );
}

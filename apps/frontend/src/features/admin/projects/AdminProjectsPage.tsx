import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  FolderKanban,
  Loader2,
  Pencil,
  Plus,
  Star,
  Trash2,
  X,
} from "lucide-react";
import type { ProjectDto, ProjectMediaItem, RoleDto } from "@portfolio/shared-types";
import { ProjectPreview } from "@/components/common/ProjectPreview";
import {
  fetchAdminProjects,
  fetchAdminRoles,
  removeAdminProject,
  saveAdminProject,
} from "@/services/adminApi";
import { AdminAssetUploader } from "../components/AdminAssetUploader";
import { AdminConfirmModal } from "../components/AdminConfirmModal";

interface AdminProjectsPageProps {
  onPortfolioChanged: () => Promise<void> | void;
}

type ProjectModalStep = "basic" | "media" | "links" | "details";

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
}

export function AdminProjectsPage({
  onPortfolioChanged,
}: AdminProjectsPageProps) {
  const [projects, setProjects] = useState<ProjectDto[]>([]);
  const [roles, setRoles] = useState<RoleDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [step, setStep] = useState<ProjectModalStep>("basic");
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProjectDto | null>(null);

  // Project Form State
  const [idSlug, setIdSlug] = useState("");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [description, setDescription] = useState("");
  const [highlightsInput, setHighlightsInput] = useState("");
  const [techInput, setTechInput] = useState("");
  const [skillsInput, setSkillsInput] = useState("");
  const [coverUrl, setCoverUrl] = useState("");
  const [galleryUrls, setGalleryUrls] = useState<string[]>([]);
  const [caseStudyUrl, setCaseStudyUrl] = useState("");
  const [documentationUrl, setDocumentationUrl] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [liveUrl, setLiveUrl] = useState("");
  const [relatedRoleIds, setRelatedRoleIds] = useState<string[]>([]);
  const [featured, setFeatured] = useState(false);
  const [isPublished, setIsPublished] = useState(true);
  const [displayOrder, setDisplayOrder] = useState(1);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [projRes, rolesRes] = await Promise.all([
        fetchAdminProjects(),
        fetchAdminRoles(),
      ]);
      setProjects(projRes.projects);
      setRoles(rolesRes.roles);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load projects.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const openCreateModal = () => {
    setEditingSlug(null);
    setStep("basic");
    setIdSlug("");
    setTitle("");
    setCategory("Full Stack Development");
    setShortDescription("");
    setDescription("");
    setHighlightsInput("");
    setTechInput("");
    setSkillsInput("");
    setCoverUrl("");
    setGalleryUrls([]);
    setCaseStudyUrl("");
    setDocumentationUrl("");
    setGithubUrl("");
    setLiveUrl("");
    setRelatedRoleIds([]);
    setFeatured(false);
    setIsPublished(true);
    setDisplayOrder(projects.length + 1);
    setError(null);
    setModalOpen(true);
  };

  const openEditModal = (project: ProjectDto) => {
    setEditingSlug(project.id);
    setStep("basic");
    setIdSlug(project.id);
    setTitle(project.title);
    setCategory(project.category);
    setShortDescription(project.shortDescription);
    setDescription(project.description);
    setHighlightsInput(project.verifiedHighlights.join("\n"));
    setTechInput(project.technologies.join(", "));
    setSkillsInput((project.skills ?? []).join(", "));
    setCoverUrl(project.screenshots[0] ?? "");
    setGalleryUrls(project.screenshots.slice(1));
    setCaseStudyUrl(project.caseStudyUrl ?? "");
    setDocumentationUrl(project.documentationUrl ?? "");
    setGithubUrl(project.githubUrl ?? "");
    setLiveUrl(project.liveUrl ?? "");
    setRelatedRoleIds(project.relatedRoleIds ?? []);
    setFeatured(project.featured);
    setIsPublished(project.isPublished !== false);
    setDisplayOrder(project.displayOrder ?? 1);
    setError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setFeedback(null);

    try {
      const slug = idSlug.trim() || slugify(title);
      const screenshots = [coverUrl.trim(), ...galleryUrls].filter(Boolean);
      const media: ProjectMediaItem[] = [
        ...screenshots.map((url, idx) => ({
          id: `media-${idx + 1}`,
          url,
          caption: idx === 0 ? `${title} cover` : `${title} screenshot ${idx}`,
          mediaType: idx === 0 ? ("thumbnail" as const) : ("screenshot" as const),
          sortOrder: idx + 1,
        })),
        ...(caseStudyUrl.trim()
          ? [
              {
                id: "case-study-doc",
                url: caseStudyUrl.trim(),
                caption: `${title} Case Study`,
                mediaType: "case_study" as const,
                sortOrder: 99,
              },
            ]
          : []),
      ];

      await saveAdminProject(
        {
          id: slug,
          title: title.trim(),
          category: category.trim(),
          shortDescription: shortDescription.trim(),
          description: description.trim(),
          featured,
          isPublished,
          displayOrder: Number(displayOrder) || 0,
          technologies: techInput
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          skills: skillsInput
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          verifiedHighlights: highlightsInput
            .split("\n")
            .map((s) => s.trim())
            .filter(Boolean),
          documentationSummary: description.trim(),
          screenshots,
          media,
          githubUrl: githubUrl.trim() || null,
          liveUrl: liveUrl.trim() || null,
          documentationUrl: documentationUrl.trim() || null,
          caseStudyUrl: caseStudyUrl.trim() || null,
          relatedRoleIds,
          visualTheme: "custom",
        },
        editingSlug ?? undefined,
      );

      setModalOpen(false);
      await load();
      await onPortfolioChanged();
      setFeedback(`Saved project "${title.trim()}" and synced live portfolio.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save project.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await removeAdminProject(deleteTarget.id);
      setDeleteTarget(null);
      await load();
      await onPortfolioChanged();
      setFeedback(`Deleted project "${deleteTarget.title}".`);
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
            Projects
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            Publish portfolio projects, upload cover images/screenshots, and bind roles cleanly.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          style={{ background: "var(--gradient-accent-btn)" }}
          className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-[var(--text-on-accent)] shadow-[var(--shadow-card)]"
        >
          <Plus className="h-4 w-4" />
          <span>Add Project</span>
        </button>
      </div>

      {feedback && (
        <div className="rounded-xl border border-[var(--accent-emerald)]/35 bg-[var(--accent-emerald)]/10 px-4 py-2.5 text-xs text-[var(--accent-emerald)]">
          {feedback}
        </div>
      )}
      {error && !modalOpen && (
        <div
          role="alert"
          className="rounded-xl border border-[#E56B6F]/35 bg-[#E56B6F]/10 px-4 py-2.5 text-xs text-[#E56B6F]"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex h-48 items-center justify-center gap-2 text-xs text-[var(--text-muted)]">
          <Loader2 className="h-4 w-4 animate-spin text-[var(--accent-gold)]" />
          <span>Loading projects...</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {projects.map((proj) => (
            <article
              key={proj.id}
              className="surface-card flex flex-col justify-between rounded-2xl p-4"
            >
              <div>
                <ProjectPreview project={proj} className="h-36 w-full" />
                <div className="mt-3 flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-bold text-[var(--text-primary)]">
                      {proj.title}
                    </h3>
                    <p className="mt-0.5 line-clamp-2 text-xs text-[var(--text-secondary)]">
                      {proj.shortDescription}
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      proj.isPublished !== false
                        ? "bg-[var(--accent-emerald)]/15 text-[var(--accent-emerald)]"
                        : "bg-[var(--surface-3)] text-[var(--text-muted)]"
                    }`}
                  >
                    {proj.isPublished !== false ? "Published" : "Draft"}
                  </span>
                  {proj.featured && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-gold)]/15 px-2 py-0.5 text-[10px] font-semibold text-[var(--accent-gold)]">
                      <Star className="h-2.5 w-2.5" />
                      Featured
                    </span>
                  )}
                  <span className="rounded-full bg-[var(--surface-2)] px-2 py-0.5 text-[10px] text-[var(--text-muted)]">
                    Roles: {proj.relatedRoleIds?.length ?? 0}
                  </span>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
                <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)]">
                  <FolderKanban className="h-3.5 w-3.5 text-[var(--accent-cyan)]" />
                  <span className="font-mono-code">#{proj.id}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEditModal(proj)}
                    aria-label={`Edit ${proj.title}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--accent-gold)]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(proj)}
                    aria-label={`Delete ${proj.title}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[#E56B6F] hover:bg-[#E56B6F]/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* 4-Step Tabbed Add/Edit Modal */}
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
              aria-label="Close project modal"
              className="absolute top-5 right-5 inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--surface-2)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <X className="h-4 w-4" />
            </button>

            <h3 className="text-lg font-bold text-[var(--text-primary)]">
              {editingSlug ? `Edit Project — ${title}` : "Add Project"}
            </h3>

            {/* 4 Step Tabs */}
            <div className="mt-4 flex flex-wrap gap-2 border-b border-[var(--border-subtle)] pb-3">
              {(
                [
                  { id: "basic", label: "Basic Info" },
                  { id: "media", label: "Media & Cover" },
                  { id: "links", label: "Links & Docs" },
                  { id: "details", label: "Details & Roles" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStep(tab.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    step === tab.id
                      ? "bg-[var(--accent-gold)] text-[var(--text-on-accent)]"
                      : "bg-[var(--surface-2)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <form onSubmit={(e) => void handleSave(e)} className="mt-5 space-y-4">
              {step === "basic" && (
                <>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                        Project Title *
                      </label>
                      <input
                        required
                        value={title}
                        onChange={(e) => {
                          setTitle(e.target.value);
                          if (!editingSlug) setIdSlug(slugify(e.target.value));
                        }}
                        placeholder="e.g., UNVERSE — A Secret World"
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
                        placeholder="unverse"
                        className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3.5 py-2 font-mono-code text-xs text-[var(--text-primary)]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                        Category *
                      </label>
                      <input
                        required
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
                      />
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

                  <div>
                    <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                      Short Caption * (Shown on public card)
                    </label>
                    <input
                      required
                      value={shortDescription}
                      onChange={(e) => setShortDescription(e.target.value)}
                      placeholder="Concise one-line project summary"
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
                    />
                  </div>

                  <div className="flex flex-wrap gap-6 pt-1">
                    <label className="flex items-center gap-2 text-xs font-medium text-[var(--text-primary)]">
                      <input
                        type="checkbox"
                        checked={featured}
                        onChange={(e) => setFeatured(e.target.checked)}
                        className="accent-[var(--accent-gold)]"
                      />
                      <span>Featured on Home Showcase</span>
                    </label>
                    <label className="flex items-center gap-2 text-xs font-medium text-[var(--text-primary)]">
                      <input
                        type="checkbox"
                        checked={isPublished}
                        onChange={(e) => setIsPublished(e.target.checked)}
                        className="accent-[var(--accent-gold)]"
                      />
                      <span>Published (uncheck for Draft)</span>
                    </label>
                  </div>
                </>
              )}

              {step === "media" && (
                <>
                  <AdminAssetUploader
                    label="Cover Image"
                    bucket="project-assets"
                    accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                    hint="PNG, JPG, WebP (Max 10 MiB) — verified on server"
                    value={coverUrl}
                    onUploaded={(res) => {
                      if (res.publicUrl) setCoverUrl(res.publicUrl);
                    }}
                    onClear={() => setCoverUrl("")}
                  />

                  <AdminAssetUploader
                    label="Add Screenshot to Gallery"
                    bucket="project-assets"
                    accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                    hint="Additional project gallery screenshot"
                    value={null}
                    onUploaded={(res) => {
                      if (res.publicUrl) {
                        setGalleryUrls((prev) => [...prev, res.publicUrl!]);
                      }
                    }}
                  />

                  {galleryUrls.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-xs font-medium text-[var(--text-secondary)]">
                        Additional Gallery Images ({galleryUrls.length})
                      </p>
                      {galleryUrls.map((url, idx) => (
                        <div
                          key={`${url}-${idx}`}
                          className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3 py-2 text-xs"
                        >
                          <span className="truncate font-mono-code text-[11px] text-[var(--text-secondary)]">
                            {url}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setGalleryUrls((prev) =>
                                prev.filter((_, i) => i !== idx),
                              )
                            }
                            className="text-[#E56B6F] hover:underline"
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <AdminAssetUploader
                    label="Case Study / Architecture PDF"
                    bucket="project-assets"
                    accept=".pdf,application/pdf"
                    hint="PDF (Max 10 MiB)"
                    value={caseStudyUrl}
                    isPdf
                    onUploaded={(res) => {
                      if (res.publicUrl) setCaseStudyUrl(res.publicUrl);
                    }}
                    onClear={() => setCaseStudyUrl("")}
                  />
                </>
              )}

              {step === "links" && (
                <div className="space-y-4">
                  <div>
                    <label className="mb-1 flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>GitHub Repository URL</span>
                    </label>
                    <input
                      value={githubUrl}
                      onChange={(e) => setGithubUrl(e.target.value)}
                      placeholder="https://github.com/..."
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                      Live Demo URL
                    </label>
                    <input
                      value={liveUrl}
                      onChange={(e) => setLiveUrl(e.target.value)}
                      placeholder="https://your-demo.com"
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                      Case Study URL (or leave uploaded PDF from Media tab)
                    </label>
                    <input
                      value={caseStudyUrl}
                      onChange={(e) => setCaseStudyUrl(e.target.value)}
                      placeholder="https://..."
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                      Documentation File / URL
                    </label>
                    <input
                      value={documentationUrl}
                      onChange={(e) => setDocumentationUrl(e.target.value)}
                      placeholder="https://..."
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
                    />
                  </div>
                </div>
              )}

              {step === "details" && (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                      Full Description *
                    </label>
                    <textarea
                      rows={4}
                      required
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                      Key Highlights (one bullet per line)
                    </label>
                    <textarea
                      rows={3}
                      value={highlightsInput}
                      onChange={(e) => setHighlightsInput(e.target.value)}
                      placeholder="Modular NestJS REST architecture&#10;PostgreSQL & Prisma data layer"
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3.5 py-2 text-xs text-[var(--text-primary)]"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                        Technology Tags (comma-separated)
                      </label>
                      <input
                        value={techInput}
                        onChange={(e) => setTechInput(e.target.value)}
                        placeholder="React, TypeScript, Tailwind CSS"
                        className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                        Skills (comma-separated)
                      </label>
                      <input
                        value={skillsInput}
                        onChange={(e) => setSkillsInput(e.target.value)}
                        placeholder="API Design, State Architecture"
                        className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
                      />
                    </div>
                  </div>

                  <div>
                    <p className="mb-2 text-xs font-medium text-[var(--text-secondary)]">
                      Assign to Roles ({relatedRoleIds.length})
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
                </>
              )}

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-[#E56B6F]/35 bg-[#E56B6F]/10 px-3.5 py-2.5 text-xs text-[#E56B6F]"
                >
                  {error}
                </div>
              )}

              <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-4">
                <div className="flex gap-2">
                  {step !== "basic" && (
                    <button
                      type="button"
                      onClick={() =>
                        setStep(
                          step === "details"
                            ? "links"
                            : step === "links"
                              ? "media"
                              : "basic",
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] px-3.5 py-2 text-xs font-semibold text-[var(--text-secondary)]"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      <span>Back</span>
                    </button>
                  )}
                  {step !== "details" && (
                    <button
                      type="button"
                      onClick={() =>
                        setStep(
                          step === "basic"
                            ? "media"
                            : step === "media"
                              ? "links"
                              : "details",
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-strong)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-gold)]"
                    >
                      <span>Next</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  style={{ background: "var(--gradient-accent-btn)" }}
                  className="rounded-xl px-5 py-2 text-xs font-semibold text-[var(--text-on-accent)] disabled:opacity-60"
                >
                  {saving ? "Saving..." : "Save Project"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <AdminConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Project"
        description={
          deleteTarget
            ? `Permanently delete "${deleteTarget.title}" and detach its media and role mappings?`
            : ""
        }
        busy={saving}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleDelete()}
      />
    </div>
  );
}

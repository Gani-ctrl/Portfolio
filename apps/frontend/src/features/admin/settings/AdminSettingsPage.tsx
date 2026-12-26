import { useCallback, useEffect, useState, type FormEvent } from "react";
import { CheckCircle2, Globe, Loader2, Share2, ShieldCheck, Sliders } from "lucide-react";
import type { PublicVisibilitySettings, SocialLinkDto } from "@portfolio/shared-types";
import { fetchAdminSettings, saveAdminSettings } from "@/services/adminApi";
import { AdminAssetUploader } from "../components/AdminAssetUploader";

interface AdminSettingsPageProps {
  onPortfolioChanged: () => Promise<void> | void;
}

type SettingsTab = "general" | "social" | "seo" | "visibility";

export function AdminSettingsPage({
  onPortfolioChanged,
}: AdminSettingsPageProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>("general");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const [siteTitle, setSiteTitle] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [tagline, setTagline] = useState("");
  const [email, setEmail] = useState("");
  const [seoTitle, setSeoTitle] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [ogImageUrl, setOgImageUrl] = useState("");
  const [defaultTheme, setDefaultTheme] = useState<"dark" | "light">("dark");
  const [publicSections, setPublicSections] = useState<PublicVisibilitySettings>({
    roles: true,
    techStack: true,
    projects: true,
    certificates: true,
    contact: true,
    resume: true,
  });
  const [socialLinks, setSocialLinks] = useState<SocialLinkDto[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { settings, socialLinks: links } = await fetchAdminSettings();
      setSiteTitle(settings.siteTitle);
      setOwnerName(settings.ownerName);
      setTagline(settings.tagline ?? "");
      setEmail(settings.email);
      setSeoTitle(settings.seoTitle ?? settings.siteTitle);
      setSeoDescription(settings.seoDescription ?? "");
      setOgImageUrl(settings.ogImageUrl ?? "");
      setDefaultTheme(settings.defaultTheme);
      if (settings.publicSections) {
        setPublicSections(settings.publicSections);
      }
      setSocialLinks(links);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load site settings.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const updateSocial = (id: SocialLinkDto["id"], patch: Partial<SocialLinkDto>) => {
    setSocialLinks((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
  };

  const handleSave = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSavedMsg(null);
    try {
      await saveAdminSettings({
        siteTitle: siteTitle.trim(),
        ownerName: ownerName.trim(),
        tagline: tagline.trim(),
        email: email.trim(),
        seoTitle: seoTitle.trim(),
        seoDescription: seoDescription.trim(),
        ogImageUrl: ogImageUrl.trim() || null,
        defaultTheme,
        publicSections,
        socialLinks: socialLinks.map((s) => ({
          id: s.id,
          label: s.label,
          subtitle: s.subtitle ?? s.handle ?? s.label,
          handle: s.handle ?? null,
          url: s.url?.trim() || null,
          isPublished: s.isPublished !== false,
        })),
      });

      await onPortfolioChanged();
      setSavedMsg("Site settings synchronized across public portfolio.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save settings.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-48 items-center justify-center gap-2 text-xs text-[var(--text-muted)]">
        <Loader2 className="h-4 w-4 animate-spin text-[var(--accent-gold)]" />
        <span>Loading settings...</span>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
          Site Settings
        </h2>
        <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
          Configure portfolio identity, social URLs, SEO/Open Graph tags, and section visibility.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Sub-navigation matching visual reference */}
        <div className="surface-card h-fit space-y-1 rounded-2xl p-3 lg:col-span-3">
          {(
            [
              { key: "general", label: "General", icon: Sliders },
              { key: "social", label: "Social Links", icon: Share2 },
              { key: "seo", label: "SEO & Open Graph", icon: Globe },
              { key: "visibility", label: "Visibility & Theme", icon: ShieldCheck },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold transition-colors ${
                  active
                    ? "bg-[var(--accent-gold)] text-[var(--text-on-accent)]"
                    : "text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)]"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Settings Form */}
        <form
          onSubmit={(e) => void handleSave(e)}
          className="surface-card space-y-5 rounded-2xl p-6 lg:col-span-9"
        >
          {activeTab === "general" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                    Portfolio Title
                  </label>
                  <input
                    required
                    value={siteTitle}
                    onChange={(e) => setSiteTitle(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                    Owner Display Name
                  </label>
                  <input
                    required
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                    Public Contact Email
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                    Tagline
                  </label>
                  <input
                    value={tagline}
                    onChange={(e) => setTagline(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === "social" && (
            <div className="space-y-4">
              {socialLinks.map((link) => (
                <div
                  key={link.id}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)]/60 p-4"
                >
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-bold text-[var(--text-primary)]">
                      {link.label}
                    </span>
                    <label className="flex items-center gap-2 text-[11px] text-[var(--text-secondary)]">
                      <input
                        type="checkbox"
                        checked={link.isPublished !== false}
                        onChange={(e) =>
                          updateSocial(link.id, { isPublished: e.target.checked })
                        }
                        className="accent-[var(--accent-gold)]"
                      />
                      <span>Show publicly</span>
                    </label>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <input
                      value={link.subtitle ?? link.handle ?? ""}
                      onChange={(e) =>
                        updateSocial(link.id, {
                          subtitle: e.target.value,
                          handle: e.target.value,
                        })
                      }
                      placeholder="Handle or subtitle"
                      className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-1)] px-3 py-1.5 text-xs text-[var(--text-primary)]"
                    />
                    <input
                      value={link.url ?? ""}
                      onChange={(e) => updateSocial(link.id, { url: e.target.value })}
                      placeholder="https://..."
                      className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-1)] px-3 py-1.5 text-xs text-[var(--text-primary)]"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === "seo" && (
            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  SEO Document Title
                </label>
                <input
                  required
                  value={seoTitle}
                  onChange={(e) => setSeoTitle(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  SEO Meta Description
                </label>
                <textarea
                  rows={3}
                  required
                  value={seoDescription}
                  onChange={(e) => setSeoDescription(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
                />
              </div>

              <AdminAssetUploader
                label="Open Graph Social Share Image"
                bucket="portfolio-assets"
                accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                hint="Recommended 1200x630 PNG/JPG"
                value={ogImageUrl}
                onUploaded={(res) => {
                  if (res.publicUrl) setOgImageUrl(res.publicUrl);
                }}
                onClear={() => setOgImageUrl("")}
              />
            </div>
          )}

          {activeTab === "visibility" && (
            <div className="space-y-5">
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  Default Portfolio Theme
                </label>
                <select
                  value={defaultTheme}
                  onChange={(e) =>
                    setDefaultTheme(e.target.value === "light" ? "light" : "dark")
                  }
                  className="w-full max-w-xs rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
                >
                  <option value="dark">Obsidian Dark (Default)</option>
                  <option value="light">Editorial Pearl Light</option>
                </select>
              </div>

              <div>
                <p className="mb-2.5 text-xs font-semibold text-[var(--text-primary)]">
                  Public Section Visibility
                </p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {(
                    [
                      { key: "roles", label: "Roles I'm Interested In" },
                      { key: "techStack", label: "Tech Stack" },
                      { key: "projects", label: "Featured Projects" },
                      { key: "certificates", label: "Certificates" },
                      { key: "contact", label: "Contact Section" },
                      { key: "resume", label: "Public Resume Download CTA" },
                    ] as const
                  ).map((item) => (
                    <label
                      key={item.key}
                      className="flex cursor-pointer items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)]/60 px-3.5 py-2.5 text-xs font-medium text-[var(--text-primary)]"
                    >
                      <span>{item.label}</span>
                      <input
                        type="checkbox"
                        checked={publicSections[item.key]}
                        onChange={(e) =>
                          setPublicSections((prev) => ({
                            ...prev,
                            [item.key]: e.target.checked,
                          }))
                        }
                        className="accent-[var(--accent-gold)]"
                      />
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}

          {error && <p className="text-xs text-[#E56B6F]">{error}</p>}
          {savedMsg && (
            <div className="flex items-center gap-2 rounded-xl border border-[var(--accent-emerald)]/35 bg-[var(--accent-emerald)]/10 px-3.5 py-2 text-xs text-[var(--accent-emerald)]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{savedMsg}</span>
            </div>
          )}

          <div className="flex justify-end border-t border-[var(--border-subtle)] pt-4">
            <button
              type="submit"
              disabled={saving}
              style={{ background: "var(--gradient-accent-btn)" }}
              className="rounded-xl px-6 py-2.5 text-xs font-semibold text-[var(--text-on-accent)] disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { CheckCircle2, Loader2, UserRound } from "lucide-react";
import { fetchAdminProfile, saveAdminProfile } from "@/services/adminApi";
import { AdminAssetUploader } from "../components/AdminAssetUploader";

interface AdminProfilePageProps {
  onPortfolioChanged: () => Promise<void> | void;
}

export function AdminProfilePage({
  onPortfolioChanged,
}: AdminProfilePageProps) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const [fullName, setFullName] = useState("");
  const [titlesInput, setTitlesInput] = useState("");
  const [shortIntro, setShortIntro] = useState("");
  const [heroDescription, setHeroDescription] = useState("");
  const [portraitUrl, setPortraitUrl] = useState<string | null>(null);
  const [degree, setDegree] = useState("");
  const [college, setCollege] = useState("");
  const [universityStatus, setUniversityStatus] = useState("");
  const [cgpa, setCgpa] = useState("");
  const [locationLabel, setLocationLabel] = useState("");
  const [interestsInput, setInterestsInput] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { profile } = await fetchAdminProfile();
      setFullName(profile.fullName);
      setTitlesInput(profile.headlineTitles.join(" | "));
      setShortIntro(profile.shortIntro);
      setHeroDescription(profile.heroDescription);
      setPortraitUrl(profile.portraitUrl);
      setDegree(profile.degree);
      setCollege(profile.college);
      setUniversityStatus(profile.universityStatus);
      setCgpa(profile.cgpa);
      setLocationLabel(profile.locationLabel);
      setInterestsInput(profile.interests.join(", "));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load profile.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSave = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSavedMsg(null);
    try {
      const headlineTitles = titlesInput
        .split("|")
        .map((t) => t.trim())
        .filter(Boolean);
      const interests = interestsInput
        .split(",")
        .map((i) => i.trim())
        .filter(Boolean);

      await saveAdminProfile({
        fullName: fullName.trim(),
        headlineTitles:
          headlineTitles.length > 0 ? headlineTitles : ["Developer"],
        shortIntro: shortIntro.trim(),
        heroDescription: heroDescription.trim(),
        portraitUrl: portraitUrl || null,
        degree: degree.trim(),
        college: college.trim(),
        universityStatus: universityStatus.trim(),
        cgpa: cgpa.trim(),
        locationLabel: locationLabel.trim(),
        interests,
      });

      await onPortfolioChanged();
      setSavedMsg("Profile updated and synchronized with public Home section.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save profile.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-48 items-center justify-center gap-2 text-xs text-[var(--text-muted)]">
        <Loader2 className="h-4 w-4 animate-spin text-[var(--accent-gold)]" />
        <span>Loading profile configuration...</span>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
          Profile & Education
        </h2>
        <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
          Update your hero introduction, verified portrait photograph, academic record, and interests.
        </p>
      </div>

      <form
        onSubmit={(e) => void handleSave(e)}
        className="surface-card grid grid-cols-1 gap-6 rounded-2xl p-6 lg:grid-cols-12"
      >
        <div className="space-y-4 lg:col-span-4">
          <div className="flex flex-col items-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-2)]/70 p-5 text-center">
            {portraitUrl ? (
              <img
                src={portraitUrl}
                alt={fullName}
                className="h-36 w-36 rounded-2xl object-contain"
              />
            ) : (
              <div className="flex h-36 w-36 items-center justify-center rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-1)] text-[var(--accent-gold)]">
                <UserRound className="h-12 w-12" />
              </div>
            )}
            <p className="mt-3 text-sm font-bold text-[var(--text-primary)]">
              {fullName}
            </p>
            <p className="text-xs text-[var(--text-secondary)]">{college}</p>
          </div>

          <AdminAssetUploader
            label="Profile Portrait Photo"
            bucket="profile-assets"
            accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
            hint="Transparent PNG or WebP cutout recommended (Max 5 MiB)"
            value={portraitUrl}
            onUploaded={(res) => {
              if (res.publicUrl) setPortraitUrl(res.publicUrl);
            }}
            onClear={() => setPortraitUrl(null)}
          />
        </div>

        <div className="space-y-4 lg:col-span-8">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Full Name
              </label>
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Location
              </label>
              <input
                required
                value={locationLabel}
                onChange={(e) => setLocationLabel(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Hero Titles (separated by |)
              </label>
              <input
                required
                value={titlesInput}
                onChange={(e) => {
                  setTitlesInput(e.target.value);
                  setShortIntro(e.target.value);
                }}
                placeholder="Developer | Designer | Technology Enthusiast"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Short Intro Tagline
              </label>
              <input
                required
                value={shortIntro}
                onChange={(e) => setShortIntro(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              Hero Introduction Copy
            </label>
            <textarea
              rows={3}
              required
              value={heroDescription}
              onChange={(e) => setHeroDescription(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Degree
              </label>
              <input
                required
                value={degree}
                onChange={(e) => setDegree(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                College
              </label>
              <input
                required
                value={college}
                onChange={(e) => setCollege(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                University / Accreditation
              </label>
              <input
                required
                value={universityStatus}
                onChange={(e) => setUniversityStatus(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                CGPA
              </label>
              <input
                required
                value={cgpa}
                onChange={(e) => setCgpa(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              Interests (comma-separated)
            </label>
            <input
              value={interestsInput}
              onChange={(e) => setInterestsInput(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
            />
          </div>

          {error && <p className="text-xs text-[#E56B6F]">{error}</p>}
          {savedMsg && (
            <div className="flex items-center gap-2 rounded-xl border border-[var(--accent-emerald)]/35 bg-[var(--accent-emerald)]/10 px-3.5 py-2 text-xs text-[var(--accent-emerald)]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{savedMsg}</span>
            </div>
          )}

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              style={{ background: "var(--gradient-accent-btn)" }}
              className="rounded-xl px-6 py-2.5 text-xs font-semibold text-[var(--text-on-accent)] disabled:opacity-60"
            >
              {saving ? "Updating..." : "Update Profile"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

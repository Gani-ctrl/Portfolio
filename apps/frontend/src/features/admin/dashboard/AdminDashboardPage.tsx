import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Award,
  Blocks,
  CheckCircle2,
  Compass,
  Database,
  FileText,
  FolderKanban,
  Loader2,
  Mail,
  Plus,
  RefreshCw,
  UserRound,
} from "lucide-react";
import type { AdminOverviewDto } from "@portfolio/shared-types";
import { fetchAdminOverview } from "@/services/adminApi";

export type AdminSectionKey =
  | "dashboard"
  | "roles"
  | "projects"
  | "certificates"
  | "tech-stack"
  | "profile"
  | "resume"
  | "messages"
  | "settings";

interface AdminDashboardPageProps {
  onNavigate: (section: AdminSectionKey) => void;
}

export function AdminDashboardPage({ onNavigate }: AdminDashboardPageProps) {
  const [overview, setOverview] = useState<AdminOverviewDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAdminOverview();
      setOverview(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load CMS overview.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading && !overview) {
    return (
      <div className="flex h-64 items-center justify-center gap-2 text-sm text-[var(--text-secondary)]">
        <Loader2 className="h-5 w-5 animate-spin text-[var(--accent-gold)]" />
        <span>Loading real database counts...</span>
      </div>
    );
  }

  if (error && !overview) {
    return (
      <div className="surface-card rounded-2xl p-6 text-sm text-[#E56B6F]">
        <p>{error}</p>
        <button
          type="button"
          onClick={() => void load()}
          className="mt-3 rounded-lg border border-[var(--border-medium)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)]"
        >
          Retry
        </button>
      </div>
    );
  }

  const stats = [
    {
      label: "Roles",
      value: overview?.counts.roles ?? 0,
      icon: Compass,
      accent: "text-[var(--accent-violet)]",
      section: "roles" as AdminSectionKey,
    },
    {
      label: "Projects",
      value: overview?.counts.projects ?? 0,
      icon: FolderKanban,
      accent: "text-[var(--accent-cyan)]",
      section: "projects" as AdminSectionKey,
    },
    {
      label: "Certificates",
      value: overview?.counts.certificates ?? 0,
      icon: Award,
      accent: "text-[var(--accent-gold)]",
      section: "certificates" as AdminSectionKey,
    },
    {
      label: "Tech Stack",
      value: overview?.counts.technologies ?? 0,
      icon: Blocks,
      accent: "text-[var(--accent-emerald)]",
      section: "tech-stack" as AdminSectionKey,
    },
    {
      label: "Unread Messages",
      value: overview?.counts.unreadMessages ?? 0,
      icon: Mail,
      accent: "text-[var(--accent-blue)]",
      section: "messages" as AdminSectionKey,
    },
  ];

  const quickActions: Array<{
    label: string;
    icon: typeof Plus;
    section: AdminSectionKey;
  }> = [
    { label: "Add Project", icon: FolderKanban, section: "projects" },
    { label: "Add Certificate", icon: Award, section: "certificates" },
    { label: "Manage Roles", icon: Compass, section: "roles" },
    { label: "Edit Tech Stack", icon: Blocks, section: "tech-stack" },
    { label: "Update Profile", icon: UserRound, section: "profile" },
    { label: "Upload Resume", icon: FileText, section: "resume" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
            Portfolio Overview
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            Live database statistics across roles, projects, credentials, and inbox messages.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Database & Storage Persistence Status */}
      {overview?.persistenceStatus && (
        <div
          role="status"
          className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs ${
            overview.persistenceStatus.mode === "supabase"
              ? "border-[var(--accent-emerald)]/35 bg-[var(--accent-emerald)]/10 text-[var(--text-primary)]"
              : overview.persistenceStatus.mode === "dev-fallback"
                ? "border-[var(--accent-gold)]/40 bg-[var(--accent-gold)]/10 text-[var(--text-primary)]"
                : "border-[#E56B6F]/45 bg-[#E56B6F]/10 text-[#E56B6F]"
          }`}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            {overview.persistenceStatus.mode === "supabase" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--accent-emerald)]" />
            ) : (
              <AlertTriangle
                className={`h-4 w-4 shrink-0 ${
                  overview.persistenceStatus.mode === "dev-fallback"
                    ? "text-[var(--accent-gold)]"
                    : "text-[#E56B6F]"
                }`}
              />
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 font-semibold">
                <Database className="h-3.5 w-3.5 opacity-80" />
                <span>
                  {overview.persistenceStatus.mode === "supabase"
                    ? "Supabase DB & Storage Connected"
                    : overview.persistenceStatus.mode === "dev-fallback"
                      ? "Local Dev Fallback Active (Not Synced to Supabase)"
                      : "Database Persistence Disconnected"}
                </span>
                {overview.persistenceStatus.projectHost && (
                  <span className="rounded-md bg-[var(--surface-2)]/80 px-2 py-0.5 font-mono-code text-[10px] font-medium text-[var(--text-secondary)]">
                    {overview.persistenceStatus.projectHost}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                {overview.persistenceStatus.message}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 text-[11px] font-medium">
            <span
              className={`rounded-full px-2.5 py-0.5 ${
                overview.persistenceStatus.connected
                  ? "bg-[var(--accent-emerald)]/15 text-[var(--accent-emerald)]"
                  : "bg-[#E56B6F]/20 text-[#E56B6F]"
              }`}
            >
              DB: {overview.persistenceStatus.connected ? "Online" : "Offline"}
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 ${
                overview.persistenceStatus.storageConnected
                  ? "bg-[var(--accent-emerald)]/15 text-[var(--accent-emerald)]"
                  : "bg-[#E56B6F]/20 text-[#E56B6F]"
              }`}
            >
              Storage: {overview.persistenceStatus.storageConnected ? "Online" : "Offline"}
            </span>
          </div>
        </div>
      )}

      {/* 5 Stat Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <button
              key={stat.label}
              type="button"
              onClick={() => onNavigate(stat.section)}
              className="surface-card group flex items-center gap-3.5 rounded-2xl p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--border-strong)]"
            >
              <Icon className={`h-6 w-6 shrink-0 ${stat.accent}`} />
              <div>
                <p className="text-2xl font-bold leading-none text-[var(--text-primary)]">
                  {stat.value}
                </p>
                <p className="mt-1 text-xs font-medium text-[var(--text-secondary)]">
                  {stat.label}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Recent Messages + Quick Actions */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="surface-card rounded-2xl p-5 lg:col-span-6">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Recent Messages
            </h3>
            <button
              type="button"
              onClick={() => onNavigate("messages")}
              className="text-xs font-medium text-[var(--accent-gold)] hover:underline"
            >
              View All ({overview?.counts.totalMessages ?? 0}) →
            </button>
          </div>

          <div className="mt-4 divide-y divide-[var(--border-subtle)]">
            {overview && overview.recentMessages.length > 0 ? (
              overview.recentMessages.map((msg) => (
                <button
                  key={msg.id}
                  type="button"
                  onClick={() => onNavigate("messages")}
                  className="flex w-full items-center justify-between gap-3 py-3 text-left transition-colors hover:bg-[var(--surface-2)]/40 rounded-lg px-2"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--surface-2)] text-xs font-bold text-[var(--accent-gold)]">
                      {msg.senderName
                        .split(" ")
                        .slice(0, 2)
                        .map((w) => w[0]?.toUpperCase() ?? "")
                        .join("")}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                        {msg.senderName}
                      </p>
                      <p className="truncate text-xs text-[var(--text-secondary)]">
                        {msg.subject}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-[11px] text-[var(--text-muted)]">
                      {new Date(msg.createdAt).toLocaleDateString()}
                    </span>
                    {msg.status === "new" && (
                      <span
                        title="Unread"
                        className="h-2 w-2 rounded-full bg-[var(--accent-gold)]"
                      />
                    )}
                  </div>
                </button>
              ))
            ) : (
              <p className="py-8 text-center text-xs text-[var(--text-muted)]">
                No contact messages yet. Submissions from the Contact form appear here automatically.
              </p>
            )}
          </div>
        </div>

        <div className="surface-card rounded-2xl p-5 lg:col-span-6">
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            Quick Actions
          </h3>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {quickActions.map((act) => {
              const Icon = act.icon;
              return (
                <button
                  key={act.label}
                  type="button"
                  onClick={() => onNavigate(act.section)}
                  className="flex flex-col items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)]/70 px-3 py-4 text-center transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)]"
                >
                  <Icon className="h-5 w-5 text-[var(--accent-gold)]" />
                  <span className="text-xs font-medium text-[var(--text-primary)]">
                    {act.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="surface-card rounded-2xl p-5">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-[var(--accent-cyan)]" />
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            Recent Admin Activity
          </h3>
        </div>

        <div className="mt-4 space-y-2">
          {overview && overview.recentActivity.length > 0 ? (
            overview.recentActivity.slice(0, 8).map((entry) => (
              <div
                key={entry.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)]/40 px-3.5 py-2.5 text-xs"
              >
                <div className="flex items-center gap-2.5">
                  <span className="rounded-md bg-[var(--surface-3)] px-2 py-0.5 font-mono-code text-[10px] uppercase text-[var(--accent-gold)]">
                    {entry.entityType}
                  </span>
                  <span className="text-[var(--text-primary)]">{entry.summary}</span>
                </div>
                <span className="text-[11px] text-[var(--text-muted)]">
                  {new Date(entry.createdAt).toLocaleString()}
                </span>
              </div>
            ))
          ) : (
            <p className="py-4 text-center text-xs text-[var(--text-muted)]">
              Administrative changes will appear in this audit feed.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

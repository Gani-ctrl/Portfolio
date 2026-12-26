import { useCallback, useEffect, useState } from "react";
import {
  Award,
  Bell,
  Blocks,
  ChevronLeft,
  ChevronRight,
  Compass,
  Database,
  ExternalLink,
  FileText,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Settings,
  UserRound,
  X,
} from "lucide-react";
import type { AdminPersistenceStatusDto, AdminUserDto } from "@portfolio/shared-types";
import { GdMonogram } from "@/components/common/GdMonogram";
import { ThemeToggle } from "@/components/navigation/ThemeToggle";
import { fetchAdminOverview, logoutAdminAccount } from "@/services/adminApi";
import { AdminCertificatesPage } from "./certificates/AdminCertificatesPage";
import {
  AdminDashboardPage,
  type AdminSectionKey,
} from "./dashboard/AdminDashboardPage";
import { AdminMessagesPage } from "./messages/AdminMessagesPage";
import { AdminProfilePage } from "./profile/AdminProfilePage";
import { AdminProjectsPage } from "./projects/AdminProjectsPage";
import { AdminResumePage } from "./resume/AdminResumePage";
import { AdminRolesPage } from "./roles/AdminRolesPage";
import { AdminSettingsPage } from "./settings/AdminSettingsPage";
import { AdminTechStackPage } from "./tech-stack/AdminTechStackPage";

interface AdminWorkspaceProps {
  user: AdminUserDto;
  onExitPreview: () => void;
  onLoggedOut: () => void;
  onPortfolioChanged: () => Promise<void> | void;
}

function computeGreeting(displayName: string): string {
  const hour = new Date().getHours();
  const part = hour < 12 ? "Good Morning" : hour < 18 ? "Good Afternoon" : "Good Evening";
  const firstName = displayName.split(" ").pop() || displayName;
  return `${part}, ${firstName}`;
}

export default function AdminWorkspace({
  user,
  onExitPreview,
  onLoggedOut,
  onPortfolioChanged,
}: AdminWorkspaceProps) {
  const [section, setSection] = useState<AdminSectionKey>("dashboard");
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [persistenceStatus, setPersistenceStatus] =
    useState<AdminPersistenceStatusDto | null>(null);

  const refreshAdminTelemetry = useCallback(async () => {
    try {
      const overview = await fetchAdminOverview();
      setUnreadCount(overview.counts.unreadMessages);
      if (overview.persistenceStatus) {
        setPersistenceStatus(overview.persistenceStatus);
      }
    } catch {
      // Keep last known status on transient read failure
    }
  }, []);

  useEffect(() => {
    void refreshAdminTelemetry();
  }, [refreshAdminTelemetry]);

  const handleLogout = async () => {
    await logoutAdminAccount();
    onLoggedOut();
  };

  const navItems: Array<{
    key: AdminSectionKey;
    label: string;
    icon: typeof LayoutDashboard;
    badge?: number;
  }> = [
    { key: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { key: "roles", label: "My Roles", icon: Compass },
    { key: "projects", label: "Projects", icon: FolderKanban },
    { key: "certificates", label: "Certificates", icon: Award },
    { key: "tech-stack", label: "Tech Stack", icon: Blocks },
    { key: "profile", label: "Profile", icon: UserRound },
    { key: "resume", label: "Resume", icon: FileText },
    { key: "messages", label: "Messages", icon: Mail, badge: unreadCount },
    { key: "settings", label: "Site Settings", icon: Settings },
  ];

  const selectSection = (key: AdminSectionKey) => {
    setSection(key);
    setMobileMenuOpen(false);
  };

  return (
    <div className="fixed inset-0 z-[65] flex bg-[var(--bg-obsidian)] text-[var(--text-primary)]">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-midnight)] transition-all duration-200 lg:flex ${
          collapsed ? "w-20" : "w-64"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-[var(--border-subtle)] px-4">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <GdMonogram className="h-7 w-7 shrink-0" />
            {!collapsed && (
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-[var(--text-primary)]">
                  Portfolio CMS
                </p>
                <p className="truncate text-[10px] text-[var(--text-muted)]">
                  Content Management
                </p>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            {collapsed ? (
              <ChevronRight className="h-3.5 w-3.5" />
            ) : (
              <ChevronLeft className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        <nav
          aria-label="Admin CMS Navigation"
          className="flex-1 space-y-1 overflow-y-auto p-3"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = section === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => selectSection(item.key)}
                title={collapsed ? item.label : undefined}
                className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold transition-all duration-150 ${
                  active
                    ? "border border-[var(--border-strong)] bg-[var(--surface-2)] text-[var(--accent-gold)] shadow-[var(--shadow-card)]"
                    : "text-[var(--text-secondary)] hover:bg-[var(--surface-1)] hover:text-[var(--text-primary)]"
                }`}
              >
                <span className="flex items-center gap-3 overflow-hidden">
                  <Icon className="h-4 w-4 shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </span>
                {!collapsed && typeof item.badge === "number" && item.badge > 0 && (
                  <span className="rounded-full bg-[var(--accent-gold)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--text-on-accent)]">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-[var(--border-subtle)] p-3">
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold text-[#E56B6F] transition-colors hover:bg-[#E56B6F]/10"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-[75] flex lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div className="fixed inset-0 bg-black/65 backdrop-blur-sm" />
          <aside
            onClick={(e) => e.stopPropagation()}
            className="relative flex w-64 flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-midnight)] p-4"
          >
            <div className="flex items-center justify-between pb-4 border-b border-[var(--border-subtle)]">
              <div className="flex items-center gap-2">
                <GdMonogram className="h-6 w-6" />
                <span className="text-sm font-bold text-[var(--text-primary)]">
                  Portfolio CMS
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close admin sidebar"
                className="text-[var(--text-secondary)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="mt-3 flex-1 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = section === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => selectSection(item.key)}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-xs font-semibold ${
                      active
                        ? "bg-[var(--surface-2)] text-[var(--accent-gold)]"
                        : "text-[var(--text-secondary)]"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </span>
                    {typeof item.badge === "number" && item.badge > 0 && (
                      <span className="rounded-full bg-[var(--accent-gold)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--text-on-accent)]">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <button
              type="button"
              onClick={() => void handleLogout()}
              className="mt-2 flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold text-[#E56B6F]"
            >
              <LogOut className="h-4 w-4" />
              <span>Logout</span>
            </button>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-midnight)]/90 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open admin menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-primary)] lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div>
              <h1 className="text-sm font-bold text-[var(--text-primary)] sm:text-base">
                {computeGreeting(user.displayName)}
              </h1>
              <p className="hidden text-[11px] text-[var(--text-muted)] sm:block">
                Manage your portfolio content, roles, projects, credentials, and inbox.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {persistenceStatus && (
              <button
                type="button"
                onClick={() => selectSection("dashboard")}
                title={persistenceStatus.message}
                className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold sm:inline-flex ${
                  persistenceStatus.mode === "supabase"
                    ? "border-[var(--accent-emerald)]/35 bg-[var(--accent-emerald)]/10 text-[var(--accent-emerald)]"
                    : persistenceStatus.mode === "dev-fallback"
                      ? "border-[var(--accent-gold)]/40 bg-[var(--accent-gold)]/10 text-[var(--accent-gold)]"
                      : "border-[#E56B6F]/45 bg-[#E56B6F]/10 text-[#E56B6F]"
                }`}
              >
                <Database className="h-3 w-3" />
                <span>
                  {persistenceStatus.mode === "supabase"
                    ? "Supabase Connected"
                    : persistenceStatus.mode === "dev-fallback"
                      ? "Dev Fallback"
                      : "DB Offline"}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={onExitPreview}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-1)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            >
              <span>Public Site</span>
              <ExternalLink className="h-3 w-3" />
            </button>

            <button
              type="button"
              onClick={() => selectSection("messages")}
              aria-label="Open unread messages"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--surface-1)] text-[var(--text-secondary)] hover:text-[var(--accent-gold)]"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--accent-gold)] px-1 text-[10px] font-bold text-[var(--text-on-accent)]">
                  {unreadCount}
                </span>
              )}
            </button>

            <ThemeToggle />

            <div className="hidden items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-1)] py-1 pr-3 pl-2 sm:flex">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[var(--accent-gold)]/20 text-[11px] font-bold text-[var(--accent-gold)]">
                {user.displayName.charAt(0).toUpperCase()}
              </span>
              <div className="leading-tight">
                <p className="text-[11px] font-semibold text-[var(--text-primary)]">
                  {user.displayName}
                </p>
                <p className="text-[9px] text-[var(--text-muted)]">
                  Portfolio Admin
                </p>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-6xl">
            {section === "dashboard" && (
              <AdminDashboardPage onNavigate={selectSection} />
            )}
            {section === "roles" && (
              <AdminRolesPage onPortfolioChanged={onPortfolioChanged} />
            )}
            {section === "projects" && (
              <AdminProjectsPage onPortfolioChanged={onPortfolioChanged} />
            )}
            {section === "certificates" && (
              <AdminCertificatesPage onPortfolioChanged={onPortfolioChanged} />
            )}
            {section === "tech-stack" && (
              <AdminTechStackPage onPortfolioChanged={onPortfolioChanged} />
            )}
            {section === "profile" && (
              <AdminProfilePage onPortfolioChanged={onPortfolioChanged} />
            )}
            {section === "resume" && (
              <AdminResumePage onPortfolioChanged={onPortfolioChanged} />
            )}
            {section === "messages" && (
              <AdminMessagesPage
                onCountChange={() => void refreshAdminTelemetry()}
              />
            )}
            {section === "settings" && (
              <AdminSettingsPage onPortfolioChanged={onPortfolioChanged} />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

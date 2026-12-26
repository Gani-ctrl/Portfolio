import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import type {
  AdminUserDto,
  CertificateDto,
  HeroContent,
  ProjectDto,
} from "@portfolio/shared-types";
import { MotionConfig } from "motion/react";
import { MainLayout } from "@/app/layouts/MainLayout";
import { ThemeProvider } from "@/app/providers/ThemeProvider";
import { CertificateDetailsModal } from "@/components/modals/CertificateDetailsModal";
import { ProjectDetailsModal } from "@/components/modals/ProjectDetailsModal";
import {
  FALLBACK_HERO_CONTENT,
  NAV_ITEMS,
} from "@/data/portfolioFallback";
import { AdminLoginModal } from "@/features/admin/auth/AdminLoginModal";
import { CertificatesSection } from "@/features/certificates/CertificatesSection";
import { ContactSection } from "@/features/contact/ContactSection";
import { HeroSection } from "@/features/home/HeroSection";
import { ProjectsSection } from "@/features/projects/ProjectsSection";
import { RolesSection } from "@/features/roles/RolesSection";
import { TechStackSection } from "@/features/tech-stack/TechStackSection";
import { useActiveSection } from "@/hooks/useActiveSection";
import { usePortfolioData } from "@/hooks/usePortfolioData";
import { checkAdminSession } from "@/services/adminApi";

const AdminWorkspace = lazy(() => import("@/features/admin/AdminWorkspace"));

function PortfolioShell() {
  const {
    settings,
    profile,
    socialLinks,
    projects,
    certificates,
    techCategories,
    roles,
    roleResources,
    source,
    refresh,
  } = usePortfolioData();

  const visibility = useMemo(
    () =>
      settings.publicSections ?? {
        roles: true,
        techStack: true,
        projects: true,
        certificates: true,
        contact: true,
        resume: true,
      },
    [settings.publicSections],
  );

  const visibleNavItems = useMemo(
    () =>
      NAV_ITEMS.filter((item) => {
        if (item.id === "roles") return visibility.roles;
        if (item.id === "tech-stack") return visibility.techStack;
        if (item.id === "projects") return visibility.projects;
        if (item.id === "certificates") return visibility.certificates;
        if (item.id === "contact") return visibility.contact;
        return true;
      }),
    [visibility],
  );

  const visibleSectionIds = useMemo(
    () => visibleNavItems.map((i) => i.id),
    [visibleNavItems],
  );

  const activeSection = useActiveSection(visibleSectionIds, "home");

  const [selectedProject, setSelectedProject] = useState<ProjectDto | null>(null);
  const [selectedCertificate, setSelectedCertificate] =
    useState<CertificateDto | null>(null);

  // Private Admin Access State (zero public triggers; activated only via 5-tap GD gesture or restored session)
  const [adminLoginOpen, setAdminLoginOpen] = useState(false);
  const [adminUser, setAdminUser] = useState<AdminUserDto | null>(null);
  const [adminWorkspaceOpen, setAdminWorkspaceOpen] = useState(false);

  // Restore active admin session on page refresh only when connected to live backend
  useEffect(() => {
    if (source !== "api") return;
    let active = true;
    void checkAdminSession()
      .then((res) => {
        if (active && res.authenticated && res.user) {
          setAdminUser(res.user);
          setAdminWorkspaceOpen(true);
        }
      })
      .catch(() => {
        // Silently stay in public portfolio view
      });
    return () => {
      active = false;
    };
  }, [source]);

  // Synchronize live SEO title & description dynamically
  useEffect(() => {
    if (settings.seoTitle) {
      document.title = settings.seoTitle;
    }
    if (settings.seoDescription) {
      const descMeta = document.querySelector('meta[name="description"]');
      if (descMeta) {
        descMeta.setAttribute("content", settings.seoDescription);
      }
    }
  }, [settings.seoDescription, settings.seoTitle]);

  const heroData: HeroContent = useMemo(
    () => ({
      ...FALLBACK_HERO_CONTENT,
      fullName: profile.fullName || settings.ownerName,
      titles:
        profile.headlineTitles.length > 0
          ? profile.headlineTitles
          : FALLBACK_HERO_CONTENT.titles,
      summary: profile.heroDescription || FALLBACK_HERO_CONTENT.summary,
      resumePdfUrl: settings.resumeUrl,
      portraitUrl: profile.portraitUrl ?? settings.portraitUrl,
      portraitAlt: profile.fullName || settings.ownerName,
    }),
    [profile, settings],
  );

  const handleSecretAdminTrigger = () => {
    if (adminUser) {
      setAdminWorkspaceOpen(true);
      return;
    }
    setAdminLoginOpen(true);
  };

  return (
    <>
      <div
        aria-hidden={adminWorkspaceOpen}
        className={adminWorkspaceOpen ? "hidden" : undefined}
      >
        <MainLayout
          navItems={visibleNavItems}
          activeSection={activeSection}
          socialLinks={socialLinks}
          email={settings.email}
          ownerName={profile.fullName || settings.ownerName}
          onSecretAdminTrigger={handleSecretAdminTrigger}
        >
        <HeroSection
          hero={heroData}
          portraitUrl={profile.portraitUrl ?? settings.portraitUrl}
          resumeUrl={settings.resumeUrl}
          showResume={visibility.resume}
          resumeFileName={settings.resumeFileName}
        />

        {visibility.roles && roles.length > 0 && (
          <RolesSection
            roles={roles}
            roleResources={roleResources}
            projects={projects}
            certificates={certificates}
            onOpenProject={setSelectedProject}
            onOpenCertificate={setSelectedCertificate}
          />
        )}

        {visibility.techStack && techCategories.length > 0 && (
          <TechStackSection categories={techCategories} />
        )}

        {visibility.projects && (
          <ProjectsSection
            projects={projects}
            onOpenProject={setSelectedProject}
          />
        )}

        {visibility.certificates && (
          <CertificatesSection
            certificates={certificates}
            onOpenCertificate={setSelectedCertificate}
          />
        )}

        {visibility.contact && (
          <ContactSection
            email={settings.email}
            resumeUrl={settings.resumeUrl}
            resumeFileName={settings.resumeFileName}
            showResume={visibility.resume}
            socialLinks={socialLinks}
          />
        )}

        <ProjectDetailsModal
          project={selectedProject}
          onClose={() => setSelectedProject(null)}
        />

        <CertificateDetailsModal
          certificate={selectedCertificate}
          onClose={() => setSelectedCertificate(null)}
        />
        </MainLayout>
      </div>

      <AdminLoginModal
        open={adminLoginOpen}
        onClose={() => setAdminLoginOpen(false)}
        onAuthenticated={(session) => {
          setAdminLoginOpen(false);
          if (session.user) {
            setAdminUser(session.user);
            setAdminWorkspaceOpen(true);
          }
        }}
      />

      {adminWorkspaceOpen && adminUser && (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-[65] flex items-center justify-center bg-[var(--bg-obsidian)] text-sm text-[var(--text-secondary)]">
              Loading Portfolio CMS...
            </div>
          }
        >
          <AdminWorkspace
            user={adminUser}
            onExitPreview={() => setAdminWorkspaceOpen(false)}
            onLoggedOut={() => {
              setAdminUser(null);
              setAdminWorkspaceOpen(false);
            }}
            onPortfolioChanged={async () => {
              await refresh();
            }}
          />
        </Suspense>
      )}
    </>
  );
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <PortfolioShell />
      </ThemeProvider>
    </MotionConfig>
  );
}

export default App;

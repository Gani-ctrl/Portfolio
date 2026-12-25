import { useState } from "react";
import type { CertificateDto, ProjectDto } from "@portfolio/shared-types";
import { MotionConfig } from "motion/react";
import { MainLayout } from "@/app/layouts/MainLayout";
import { ThemeProvider } from "@/app/providers/ThemeProvider";
import { AllCertificatesModal } from "@/components/modals/AllCertificatesModal";
import { AllProjectsModal } from "@/components/modals/AllProjectsModal";
import { CertificateDetailsModal } from "@/components/modals/CertificateDetailsModal";
import { ProjectDetailsModal } from "@/components/modals/ProjectDetailsModal";
import {
  FALLBACK_HERO_CONTENT,
  NAV_ITEMS,
  SECTION_IDS,
} from "@/data/portfolioFallback";
import { CertificatesSection } from "@/features/certificates/CertificatesSection";
import { ContactSection } from "@/features/contact/ContactSection";
import { HeroSection } from "@/features/home/HeroSection";
import { ProjectsSection } from "@/features/projects/ProjectsSection";
import { RolesSection } from "@/features/roles/RolesSection";
import { TechStackSection } from "@/features/tech-stack/TechStackSection";
import { useActiveSection } from "@/hooks/useActiveSection";
import { usePortfolioData } from "@/hooks/usePortfolioData";

function PortfolioShell() {
  const activeSection = useActiveSection(SECTION_IDS, "home");
  const {
    settings,
    socialLinks,
    projects,
    certificates,
    techCategories,
    roles,
    roleResources,
  } = usePortfolioData();

  const [selectedProject, setSelectedProject] = useState<ProjectDto | null>(null);
  const [selectedCertificate, setSelectedCertificate] =
    useState<CertificateDto | null>(null);
  const [allProjectsOpen, setAllProjectsOpen] = useState(false);
  const [allCertsOpen, setAllCertsOpen] = useState(false);

  return (
    <MainLayout
      navItems={NAV_ITEMS}
      activeSection={activeSection}
      socialLinks={socialLinks}
      email={settings.email}
    >
      <HeroSection
        hero={FALLBACK_HERO_CONTENT}
        portraitUrl={settings.portraitUrl}
        resumeUrl={settings.resumeUrl}
      />

      <RolesSection
        roles={roles}
        roleResources={roleResources}
        projects={projects}
        certificates={certificates}
        onOpenProject={setSelectedProject}
        onOpenCertificate={setSelectedCertificate}
      />

      <TechStackSection categories={techCategories} />

      <ProjectsSection
        projects={projects}
        onOpenProject={setSelectedProject}
        onViewAll={() => setAllProjectsOpen(true)}
      />

      <CertificatesSection
        certificates={certificates}
        onOpenCertificate={setSelectedCertificate}
        onViewAll={() => setAllCertsOpen(true)}
      />

      <ContactSection
        email={settings.email}
        resumeUrl={settings.resumeUrl}
        socialLinks={socialLinks}
      />

      <ProjectDetailsModal
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
      />

      <CertificateDetailsModal
        certificate={selectedCertificate}
        onClose={() => setSelectedCertificate(null)}
      />

      <AllProjectsModal
        open={allProjectsOpen}
        projects={projects}
        onClose={() => setAllProjectsOpen(false)}
        onSelectProject={setSelectedProject}
      />

      <AllCertificatesModal
        open={allCertsOpen}
        certificates={certificates}
        onClose={() => setAllCertsOpen(false)}
        onSelectCertificate={setSelectedCertificate}
      />
    </MainLayout>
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

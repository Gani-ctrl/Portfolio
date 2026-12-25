import { useMemo, useState } from "react";
import { Compass } from "lucide-react";
import type {
  CertificateDto,
  ProjectDto,
  RoleDto,
  RoleResourceDto,
  RoleSlug,
} from "@portfolio/shared-types";
import { SectionHeader } from "@/components/common/SectionHeader";
import { filterActiveRoleResources } from "@/data/portfolioFallback";
import { RoleDetails } from "./RoleDetails";
import { RoleSelector } from "./RoleSelector";

interface RolesSectionProps {
  roles: RoleDto[];
  roleResources: RoleResourceDto[];
  projects: ProjectDto[];
  certificates: CertificateDto[];
  onOpenProject: (project: ProjectDto) => void;
  onOpenCertificate: (certificate: CertificateDto) => void;
}

export function RolesSection({
  roles,
  roleResources,
  projects,
  certificates,
  onOpenProject,
  onOpenCertificate,
}: RolesSectionProps) {
  const [selectedRoleId, setSelectedRoleId] = useState<RoleSlug>(
    roles[0]?.id ?? "ui-ux-developer",
  );

  const activeRole = useMemo(
    () => roles.find((r) => r.id === selectedRoleId) ?? roles[0],
    [roles, selectedRoleId],
  );

  const activeResources = useMemo(
    () =>
      activeRole
        ? filterActiveRoleResources(
            activeRole.id,
            roleResources,
            projects,
            certificates,
          )
        : [],
    [activeRole, roleResources, projects, certificates],
  );

  if (!activeRole) return null;

  return (
    <section id="roles" className="scroll-mt-20 py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="EXPLORE MY EXPERTISE"
          title="Roles I'm Interested In"
          description="Explore my technical expertise across different areas of software development, design, and emerging technologies. Select a role to discover my relevant skills, projects, and certifications."
          icon={<Compass className="h-4 w-4" />}
        />

        <RoleSelector
          roles={roles}
          selectedRoleId={activeRole.id}
          onSelectRole={setSelectedRoleId}
        />

        <RoleDetails
          role={activeRole}
          resources={activeResources}
          projects={projects}
          certificates={certificates}
          onOpenProject={onOpenProject}
          onOpenCertificate={onOpenCertificate}
        />
      </div>
    </section>
  );
}

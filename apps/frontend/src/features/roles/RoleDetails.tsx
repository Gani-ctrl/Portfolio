import { useMemo, useState } from "react";
import { Award, Layers, Link2, Sparkles, Wrench } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type {
  CertificateDto,
  ProjectDto,
  RoleDto,
  RoleResourceDto,
} from "@portfolio/shared-types";
import { ROLE_PANEL_VARIANTS } from "@/components/animations/MotionPresets";
import { RoleResourceCard } from "@/components/cards/RoleResourceCard";
import { TechLogo } from "@/components/common/TechLogo";
import { TechnologyTile } from "@/components/common/TechnologyTile";
import { RoleIllustration } from "@/components/common/VisualMotifs";
import { RoleProjectsCarousel } from "./RoleProjectsCarousel";

interface RoleDetailsProps {
  role: RoleDto;
  resources: RoleResourceDto[];
  projects: ProjectDto[];
  certificates: CertificateDto[];
  onOpenProject: (project: ProjectDto) => void;
  onOpenCertificate: (certificate: CertificateDto) => void;
}

/**
 * Fixed-Height Two-Column Role Detail Panel:
 * - Uniform desktop panel height (`lg:h-[clamp(590px,76vh,656px)]`) across all 4 roles.
 * - LEFT COLUMN: Selected Role badge, title, description, and RoleIllustration grouped tightly from the top.
 * - RIGHT COLUMN: Skills & Tools -> Design Links (4/row bounded vertical scroll) -> Projects (horizontal carousel: 2 full + 3rd peek) -> Resources / Certificates (bounded vertical scroll).
 */
export function RoleDetails({
  role,
  resources,
  projects,
  certificates,
  onOpenProject,
  onOpenCertificate,
}: RoleDetailsProps) {
  const [highlightedTool, setHighlightedTool] = useState<string | null>(null);

  const uniqueTools = role.toolCategories.flatMap((cat) => cat.items);

  const designLinks = useMemo(
    () => resources.filter((r) => r.type === "figma" && Boolean(r.url)),
    [resources],
  );

  const matchedProjects = useMemo(
    () =>
      resources
        .filter((r) => r.type === "project")
        .map((resource) => {
          const project = resource.projectId
            ? projects.find((p) => p.id === resource.projectId)
            : undefined;
          return project ? { resource, project } : null;
        })
        .filter(
          (entry): entry is { resource: RoleResourceDto; project: ProjectDto } =>
            entry !== null,
        ),
    [resources, projects],
  );

  const matchedCertificates = useMemo(
    () =>
      resources
        .filter((r) => r.type === "certificate")
        .map((resource) => {
          const certificate = resource.certificateId
            ? certificates.find((c) => c.id === resource.certificateId)
            : undefined;
          return certificate ? { resource, certificate } : null;
        })
        .filter(
          (
            entry,
          ): entry is {
            resource: RoleResourceDto;
            certificate: CertificateDto;
          } => entry !== null,
        ),
    [resources, certificates],
  );

  const otherLinks = useMemo(
    () =>
      resources.filter(
        (r) =>
          (r.type === "github" ||
            r.type === "pdf" ||
            r.type === "external-link") &&
          Boolean(r.url),
      ),
    [resources],
  );

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={role.id}
        role="tabpanel"
        aria-label={`${role.title} details`}
        variants={ROLE_PANEL_VARIANTS}
        initial="hidden"
        animate="visible"
        exit="exit"
        className="surface-card mt-6 rounded-3xl p-5 sm:p-6 lg:h-[clamp(590px,76vh,656px)] lg:overflow-hidden lg:p-7"
      >
        <div className="grid grid-cols-1 gap-6 lg:h-full lg:min-h-0 lg:grid-cols-12 lg:grid-rows-[minmax(0,1fr)] lg:gap-7">
          {/* LEFT COLUMN: Title + Description + Illustration grouped cohesively */}
          <div className="subtle-scrollbar flex min-h-0 flex-col justify-start lg:col-span-4 lg:h-full lg:overflow-y-auto lg:pr-1">
            <div>
              <span className="inline-flex items-center gap-1.5 font-mono-code text-[11px] font-medium tracking-[0.2em] text-[var(--accent-gold)] uppercase">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Selected Role</span>
              </span>

              <h3 className="mt-2.5 text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
                {role.title}
              </h3>

              <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                {role.overview}
              </p>
            </div>

            <RoleIllustration
              roleId={role.id}
              roleTitle={role.title}
              icon={role.icon}
              imageUrl={role.imageUrl}
            />
          </div>

          {/* RIGHT COLUMN: Skills & Tools -> Design Links -> Projects Carousel -> Resources -> Certificates */}
          <div className="subtle-scrollbar flex min-h-0 flex-col gap-4 lg:col-span-8 lg:h-full lg:overflow-y-auto lg:pr-1.5">
            <div className="grid shrink-0 grid-cols-1 gap-5 md:grid-cols-2">
              {/* Relevant Skills */}
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[var(--text-primary)] uppercase">
                  <Layers className="h-4 w-4 text-[var(--accent-gold)]" aria-hidden="true" />
                  <span>Relevant Skills</span>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {role.skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-2)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              {/* Technology Stack (Containerless) */}
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[var(--text-primary)] uppercase">
                  <Wrench className="h-4 w-4 text-[var(--accent-gold)]" aria-hidden="true" />
                  <span>Technologies & Tools</span>
                </div>

                <div className="mt-2.5 grid grid-cols-4 gap-x-1 gap-y-1.5">
                  {uniqueTools.map((tool) => (
                    <TechnologyTile
                      key={tool.name}
                      name={tool.name}
                      iconKey={tool.iconKey}
                      logoUrl={tool.logoUrl}
                      size="sm"
                      selected={highlightedTool === tool.name}
                      onSelect={() =>
                        setHighlightedTool((prev) =>
                          prev === tool.name ? null : tool.name,
                        )
                      }
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Design Links — 4 per desktop row in bounded vertical scroll area above Projects */}
            {designLinks.length > 0 && (
              <section
                aria-label={`${role.title} design links`}
                className="shrink-0"
              >
                <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[var(--text-primary)] uppercase">
                  <TechLogo iconKey="figma" className="h-4 w-4 shrink-0" />
                  <span>Design Links</span>
                </div>

                <div className="subtle-scrollbar mt-2.5 max-h-[208px] overflow-x-hidden overflow-y-auto pr-1 lg:max-h-[108px] lg:overscroll-y-contain">
                  <div className="grid grid-cols-1 gap-2 min-[380px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
                    {designLinks.map((resource) => (
                      <RoleResourceCard
                        key={resource.id}
                        resource={resource}
                        onOpenProject={onOpenProject}
                        onOpenCertificate={onOpenCertificate}
                      />
                    ))}
                  </div>
                </div>
              </section>
            )}

            {/* Projects — Horizontal carousel showing 2 full cards + partial 3rd card on desktop */}
            {matchedProjects.length > 0 && (
              <RoleProjectsCarousel
                roleId={role.id}
                roleTitle={role.title}
                items={matchedProjects}
                onOpenProject={onOpenProject}
              />
            )}

            {/* Other Role Resources (GitHub / Docs / External Links) */}
            {otherLinks.length > 0 && (
              <section
                aria-label={`${role.title} resources`}
                className="shrink-0"
              >
                <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[var(--text-primary)] uppercase">
                  <Link2 className="h-4 w-4 text-[var(--accent-gold)]" aria-hidden="true" />
                  <span>Resources & Files</span>
                </div>

                <div className="subtle-scrollbar mt-2.5 max-h-[168px] overflow-x-hidden overflow-y-auto pr-1 lg:max-h-[120px] lg:overscroll-y-contain">
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {otherLinks.map((resource) => (
                      <RoleResourceCard
                        key={resource.id}
                        resource={resource}
                        onOpenProject={onOpenProject}
                        onOpenCertificate={onOpenCertificate}
                      />
                    ))}
                  </div>
                </div>
              </section>
            )}

            {/* Role-Related Certificates — bounded vertical scroll area */}
            {matchedCertificates.length > 0 && (
              <section
                aria-label={`${role.title} certificates`}
                className="shrink-0"
              >
                <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[var(--text-primary)] uppercase">
                  <Award className="h-4 w-4 text-[var(--accent-gold)]" aria-hidden="true" />
                  <span>Related Certificates</span>
                </div>

                <div className="subtle-scrollbar mt-2.5 max-h-[220px] overflow-x-hidden overflow-y-auto pr-1 lg:max-h-[144px] lg:overscroll-y-contain">
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {matchedCertificates.map(({ resource, certificate }) => (
                      <RoleResourceCard
                        key={resource.id}
                        resource={resource}
                        certificate={certificate}
                        onOpenProject={onOpenProject}
                        onOpenCertificate={onOpenCertificate}
                      />
                    ))}
                  </div>
                </div>
              </section>
            )}
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

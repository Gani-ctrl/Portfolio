import { useState } from "react";
import { Layers, Sparkles, Wrench } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type {
  CertificateDto,
  ProjectDto,
  RoleDto,
  RoleResourceDto,
} from "@portfolio/shared-types";
import { ROLE_PANEL_VARIANTS } from "@/components/animations/MotionPresets";
import { RoleResourceCard } from "@/components/cards/RoleResourceCard";
import { TechnologyTile } from "@/components/common/TechnologyTile";
import { RoleIllustration } from "@/components/common/VisualMotifs";

interface RoleDetailsProps {
  role: RoleDto;
  resources: RoleResourceDto[];
  projects: ProjectDto[];
  certificates: CertificateDto[];
  onOpenProject: (project: ProjectDto) => void;
  onOpenCertificate: (certificate: CertificateDto) => void;
}

/**
 * Unified Two-Column Role Detail Panel:
 * - LEFT COLUMN: Selected role badge, title, concise overview, RoleIllustration.
 * - RIGHT COLUMN TOP: Relevant Skills + Technology Stack (containerless tiles).
 * - RIGHT COLUMN REMAINING SPACE: Single unified resource grid dynamically rendered
 *   without internal tabs, horizontal dividers, or empty placeholder boxes.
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
        className="surface-card mt-6 rounded-3xl p-6 sm:p-8"
      >
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* LEFT COLUMN: Fixed Overview + Illustration */}
          <div className="flex flex-col justify-between lg:col-span-4">
            <div>
              <span className="inline-flex items-center gap-1.5 font-mono-code text-[11px] font-medium tracking-[0.2em] text-[var(--accent-gold)] uppercase">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Selected Role</span>
              </span>

              <h3 className="mt-3 text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
                {role.title}
              </h3>

              <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                {role.overview}
              </p>
            </div>

            <RoleIllustration roleId={role.id} />
          </div>

          {/* RIGHT COLUMN: Skills + Technology Stack + Unified Resource Grid */}
          <div className="flex flex-col gap-7 lg:col-span-8">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {/* Relevant Skills */}
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[var(--text-primary)] uppercase">
                  <Layers className="h-4 w-4 text-[var(--accent-gold)]" aria-hidden="true" />
                  <span>Relevant Skills</span>
                </div>

                <div className="mt-3.5 flex flex-wrap gap-2">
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

                <div className="mt-3 grid grid-cols-4 gap-x-1 gap-y-2">
                  {uniqueTools.map((tool) => (
                    <TechnologyTile
                      key={tool.name}
                      name={tool.name}
                      iconKey={tool.iconKey}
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

            {/* Unified Resources Immediately Underneath (Projects, Certificates, Links together) */}
            {resources.length > 0 && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {resources.map((resource) => {
                  const matchedProject = resource.projectId
                    ? projects.find((p) => p.id === resource.projectId)
                    : undefined;
                  const matchedCertificate = resource.certificateId
                    ? certificates.find((c) => c.id === resource.certificateId)
                    : undefined;

                  return (
                    <RoleResourceCard
                      key={resource.id}
                      resource={resource}
                      project={matchedProject}
                      certificate={matchedCertificate}
                      onOpenProject={onOpenProject}
                      onOpenCertificate={onOpenCertificate}
                    />
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

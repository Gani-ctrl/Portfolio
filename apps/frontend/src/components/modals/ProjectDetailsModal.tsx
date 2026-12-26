import { Fragment, useEffect, useRef } from "react";
import {
  ArrowUpRight,
  FileText,
  Github,
  Layers,
  Play,
  Target,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type { ProjectDto } from "@portfolio/shared-types";
import {
  MODAL_BACKDROP_VARIANTS,
  MODAL_DIALOG_VARIANTS,
} from "@/components/animations/MotionPresets";
import { ProjectPreview } from "@/components/common/ProjectPreview";
import { useEscapeKey } from "@/hooks/useEscapeKey";
import { ProjectTechChipIcon } from "./projectTechIcons";

interface ProjectDetailsModalProps {
  project: ProjectDto | null;
  onClose: () => void;
}

function renderFormattedText(rawText: string) {
  const segments = rawText.split(/(\*\*[^*]+\*\*)/g);
  return segments.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[var(--text-primary)]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}

function cleanHighlightText(raw: string): string {
  return raw.replace(/^\s*[-•*]\s+/, "").trim();
}

export function ProjectDetailsModal({
  project,
  onClose,
}: ProjectDetailsModalProps) {
  useEscapeKey(Boolean(project), onClose);

  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!project) return;
    const prevActive = document.activeElement as HTMLElement | null;
    closeButtonRef.current?.focus();
    return () => {
      prevActive?.focus?.();
    };
  }, [project]);

  return (
    <AnimatePresence>
      {project && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-modal-title"
          variants={MODAL_BACKDROP_VARIANTS}
          initial="hidden"
          animate="visible"
          exit="exit"
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-6"
        >
          <motion.div
            variants={MODAL_DIALOG_VARIANTS}
            onClick={(e) => e.stopPropagation()}
            className="surface-card relative flex max-h-[calc(100dvh-1.5rem)] w-full max-w-[900px] flex-col overflow-hidden rounded-2xl border border-[var(--border-strong)] p-5 shadow-[var(--shadow-elevated)] sm:max-h-[92dvh] sm:p-5"
          >
            {/* Fixed Top-Right Close Button */}
            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label="Close project details"
              className="absolute top-4 right-4 z-20 inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-medium)] bg-[var(--surface-2)]/90 text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-gold)] hover:text-[var(--text-primary)] sm:top-5 sm:right-5"
            >
              <X className="h-4 w-4" />
            </button>

            {/* Modal Header: Category Badge, Title & Subtitle */}
            <div className="shrink-0 pr-12">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-gold)]/35 bg-[var(--surface-2)]/85 px-3 py-1 text-[11px] font-medium tracking-wide text-[var(--accent-gold-soft)]">
                <Layers className="h-3.5 w-3.5 text-[var(--accent-gold)]" aria-hidden="true" />
                <span>{project.category}</span>
              </span>

              <div className="mt-3 border-l-2 border-[var(--accent-gold)] pl-3.5">
                <h3
                  id="project-modal-title"
                  className="text-xl leading-tight font-bold tracking-tight text-[var(--text-primary)] sm:text-2xl"
                >
                  {project.title}
                </h3>
                {project.shortDescription && (
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
                    {project.shortDescription}
                  </p>
                )}
              </div>
            </div>

            {/* Inner Content Area (scrolls safely on tiny screens while keeping desktop unclipped) */}
            <div className="modal-scrollbar-gold mt-3 min-h-0 flex-1 space-y-3 overflow-y-auto pr-1">
              {/* Prominent Cover Image */}
              {project.screenshots?.[0] ? (
                <div className="relative flex h-36 w-full items-center justify-center overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[#070B14] sm:h-40">
                  <img
                    src={project.screenshots[0]}
                    alt={project.title}
                    className="h-full w-full object-contain [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]"
                  />
                </div>
              ) : (
                <ProjectPreview
                  project={project}
                  className="h-36 w-full sm:h-40"
                />
              )}

              {/* Independent Scrollable Overview Section */}
              <section aria-labelledby="project-overview-heading">
                <div className="flex items-center gap-2">
                  <FileText
                    className="h-4 w-4 shrink-0 text-[var(--accent-gold)]"
                    aria-hidden="true"
                  />
                  <h4
                    id="project-overview-heading"
                    className="text-sm font-semibold tracking-tight text-[var(--text-primary)]"
                  >
                    Overview
                  </h4>
                </div>
                <div
                  data-testid="project-overview-scroll"
                  tabIndex={0}
                  aria-label="Project overview description"
                  className="modal-scrollbar-gold mt-1.5 max-h-[84px] overflow-y-auto overscroll-contain rounded-xl border border-[var(--border-subtle)]/75 bg-[var(--surface-2)]/35 px-3.5 py-2 pr-3 text-sm leading-relaxed text-[var(--text-secondary)] focus-visible:outline-2 focus-visible:outline-[var(--accent-gold)]"
                >
                  {renderFormattedText(project.description)}
                </div>
              </section>

              {/* Independent Scrollable Key Engineering & Product Focus Section */}
              {project.verifiedHighlights.length > 0 && (
                <section aria-labelledby="project-highlights-heading">
                  <div className="flex items-center gap-2">
                    <Target
                      className="h-4 w-4 shrink-0 text-[var(--accent-gold)]"
                      aria-hidden="true"
                    />
                    <h4
                      id="project-highlights-heading"
                      className="text-sm font-semibold tracking-tight text-[var(--text-primary)]"
                    >
                      Key Engineering &amp; Product Focus
                    </h4>
                  </div>
                  <div
                    data-testid="project-highlights-scroll"
                    tabIndex={0}
                    aria-label="Key engineering and product focus"
                    className="modal-scrollbar-gold mt-1.5 max-h-[104px] overflow-y-auto overscroll-contain rounded-xl border border-[var(--border-subtle)]/75 bg-[var(--surface-2)]/35 px-3.5 py-2 pr-3 focus-visible:outline-2 focus-visible:outline-[var(--accent-gold)]"
                  >
                    <ul className="space-y-1.5">
                      {project.verifiedHighlights.map((highlight) => {
                        const cleanText = cleanHighlightText(highlight);
                        return (
                          <li
                            key={cleanText}
                            className="flex items-start gap-2.5 text-sm leading-relaxed text-[var(--text-secondary)]"
                          >
                            <span
                              className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent-gold)]"
                              aria-hidden="true"
                            />
                            <span>{cleanText}</span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </section>
              )}

              {/* Technologies Used — full modal width, responsive multi-row chips */}
              {project.technologies.length > 0 && (
                <section aria-labelledby="project-tech-heading">
                  <div className="flex items-center gap-2">
                    <Layers
                      className="h-4 w-4 shrink-0 text-[var(--accent-gold)]"
                      aria-hidden="true"
                    />
                    <h4
                      id="project-tech-heading"
                      className="text-sm font-semibold tracking-tight text-[var(--text-primary)]"
                    >
                      Technologies Used
                    </h4>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {project.technologies.map((tech) => (
                      <span
                        key={tech}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-medium)] bg-[var(--surface-2)]/80 px-3 py-1 text-xs font-medium text-[var(--text-primary)]"
                      >
                        <ProjectTechChipIcon name={tech} />
                        <span>{tech}</span>
                      </span>
                    ))}
                  </div>
                </section>
              )}
            </div>

            {/* Fixed Bottom Action Area: GitHub + Live Demo */}
            <div className="mt-4 shrink-0 border-t border-[var(--border-subtle)] pt-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {project.githubUrl ? (
                  <a
                    href={project.githubUrl}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      background: "var(--btn-secondary-bg)",
                      borderColor: "var(--btn-secondary-border)",
                      color: "var(--btn-secondary-text)",
                      boxShadow: "var(--btn-secondary-shadow)",
                    }}
                    className="group inline-flex items-center justify-center gap-2.5 rounded-full border px-6 py-3 text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 hover:brightness-110"
                  >
                    <Github className="h-4 w-4 shrink-0" />
                    <span>View on GitHub</span>
                    <ArrowUpRight className="h-4 w-4 shrink-0 opacity-85 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </a>
                ) : (
                  <button
                    type="button"
                    disabled
                    title="GitHub repository link is not published for this project"
                    style={{
                      background: "var(--btn-secondary-bg)",
                      borderColor: "var(--btn-secondary-border)",
                      color: "var(--btn-secondary-text)",
                    }}
                    className="inline-flex cursor-not-allowed items-center justify-center gap-2.5 rounded-full border px-6 py-3 text-sm font-semibold opacity-55"
                  >
                    <Github className="h-4 w-4 shrink-0" />
                    <span>GitHub Unavailable</span>
                  </button>
                )}

                {project.liveUrl ? (
                  <a
                    href={project.liveUrl}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      background: "var(--gradient-accent-btn)",
                    }}
                    className="group inline-flex items-center justify-center gap-2.5 rounded-full border border-[var(--border-strong)] px-6 py-3 text-sm font-semibold text-[var(--text-on-accent)] shadow-[var(--shadow-accent-btn)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-accent-btn-hover)]"
                  >
                    <Play className="h-3.5 w-3.5 shrink-0 fill-current" />
                    <span>Live Demo</span>
                    <ArrowUpRight className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </a>
                ) : (
                  <button
                    type="button"
                    disabled
                    title="Live Demo URL is not published for this project"
                    style={{
                      background: "var(--gradient-accent-btn)",
                    }}
                    className="inline-flex cursor-not-allowed items-center justify-center gap-2.5 rounded-full border border-[var(--border-subtle)] px-6 py-3 text-sm font-semibold text-[var(--text-on-accent)] opacity-50"
                  >
                    <Play className="h-3.5 w-3.5 shrink-0" />
                    <span>Live Demo</span>
                  </button>
                )}
              </div>

              {(project.documentationUrl || project.caseStudyUrl) && (
                <div className="mt-2.5 flex flex-wrap items-center justify-center gap-4 text-xs">
                  {project.documentationUrl && (
                    <a
                      href={project.documentationUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 font-medium text-[var(--text-secondary)] hover:text-[var(--accent-gold)]"
                    >
                      <FileText className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
                      <span>Documentation</span>
                    </a>
                  )}
                  {project.caseStudyUrl && (
                    <a
                      href={project.caseStudyUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 font-medium text-[var(--text-secondary)] hover:text-[var(--accent-gold)]"
                    >
                      <FileText className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
                      <span>Case Study</span>
                    </a>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

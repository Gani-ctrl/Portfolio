import { ExternalLink, FileText, Github, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type { ProjectDto } from "@portfolio/shared-types";
import {
  MODAL_BACKDROP_VARIANTS,
  MODAL_DIALOG_VARIANTS,
} from "@/components/animations/MotionPresets";
import { ProjectPreview } from "@/components/common/ProjectPreview";
import { useEscapeKey } from "@/hooks/useEscapeKey";

interface ProjectDetailsModalProps {
  project: ProjectDto | null;
  onClose: () => void;
}

export function ProjectDetailsModal({
  project,
  onClose,
}: ProjectDetailsModalProps) {
  useEscapeKey(Boolean(project), onClose);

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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
        >
          <motion.div
            variants={MODAL_DIALOG_VARIANTS}
            onClick={(e) => e.stopPropagation()}
            className="surface-card relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl p-6 sm:p-8"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close project details"
              className="absolute top-5 right-5 inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--surface-2)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            >
              <X className="h-4 w-4" />
            </button>

            <span className="font-mono-code text-[11px] tracking-[0.18em] text-[var(--accent-gold)] uppercase">
              {project.category}
            </span>

            <h3
              id="project-modal-title"
              className="mt-2 pr-10 text-2xl font-bold tracking-tight text-[var(--text-primary)]"
            >
              {project.title}
            </h3>

            <div className="mt-5">
              <ProjectPreview project={project} className="h-56 w-full" />
            </div>

            <p className="mt-5 text-sm leading-relaxed text-[var(--text-secondary)]">
              {project.description}
            </p>

            {project.verifiedHighlights.length > 0 && (
              <div className="mt-6">
                <h4 className="text-xs font-semibold tracking-wider text-[var(--text-primary)] uppercase">
                  Key Engineering & Product Focus
                </h4>
                <ul className="mt-2.5 space-y-2">
                  {project.verifiedHighlights.map((highlight) => (
                    <li
                      key={highlight}
                      className="flex items-start gap-2.5 text-sm text-[var(--text-secondary)]"
                    >
                      <span
                        className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent-gold)]"
                        aria-hidden="true"
                      />
                      <span>{highlight}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-6">
              <h4 className="text-xs font-semibold tracking-wider text-[var(--text-primary)] uppercase">
                Technologies Used
              </h4>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {project.technologies.map((tech) => (
                  <span
                    key={tech}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-2)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)]"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)]/70 p-4 text-xs text-[var(--text-secondary)]">
              {project.documentationSummary}
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              {project.liveUrl && (
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-[var(--accent-gold)] px-4 py-2 text-xs font-semibold text-[var(--text-on-accent)] transition-opacity hover:opacity-90"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>Live Demo</span>
                </a>
              )}

              {project.githubUrl && (
                <a
                  href={project.githubUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-full border border-[var(--border-medium)] bg-[var(--surface-2)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)]"
                >
                  <Github className="h-3.5 w-3.5" />
                  <span>GitHub Repository</span>
                </a>
              )}

              {project.documentationUrl && (
                <a
                  href={project.documentationUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-full border border-[var(--border-medium)] bg-[var(--surface-2)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)]"
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>Documentation</span>
                </a>
              )}

              {!project.liveUrl &&
                !project.githubUrl &&
                !project.documentationUrl && (
                  <span className="text-xs text-[var(--text-muted)]">
                    Repository and live preview URLs can be attached in Supabase when published.
                  </span>
                )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

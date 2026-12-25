import { ArrowUpRight, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type { ProjectDto } from "@portfolio/shared-types";
import {
  MODAL_BACKDROP_VARIANTS,
  MODAL_DIALOG_VARIANTS,
} from "@/components/animations/MotionPresets";
import { ProjectPreview } from "@/components/common/ProjectPreview";
import { useEscapeKey } from "@/hooks/useEscapeKey";

interface AllProjectsModalProps {
  open: boolean;
  projects: ProjectDto[];
  onClose: () => void;
  onSelectProject: (project: ProjectDto) => void;
}

export function AllProjectsModal({
  open,
  projects,
  onClose,
  onSelectProject,
}: AllProjectsModalProps) {
  useEscapeKey(open, onClose);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="all-projects-title"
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
            className="surface-card relative max-h-[88vh] w-full max-w-4xl overflow-y-auto rounded-2xl p-6 sm:p-8"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close all projects"
              className="absolute top-5 right-5 inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--surface-2)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <X className="h-4 w-4" />
            </button>

            <h3
              id="all-projects-title"
              className="text-2xl font-bold tracking-tight text-[var(--text-primary)]"
            >
              All Projects
            </h3>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Complete archive across Full-Stack, UI/UX, Software Engineering, and Applied AI.
            </p>

            <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
              {projects.map((project) => (
                <article
                  key={project.id}
                  className="surface-card flex flex-col justify-between rounded-xl p-4"
                >
                  <div>
                    <ProjectPreview project={project} className="h-36 w-full" />
                    <h4 className="mt-4 text-base font-semibold text-[var(--text-primary)]">
                      {project.title}
                    </h4>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {project.shortDescription}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between pt-2 border-t border-[var(--border-subtle)]">
                    <span className="text-[11px] font-medium text-[var(--text-muted)]">
                      {project.category}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onSelectProject(project);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-gold)] hover:underline"
                    >
                      <span>Details</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

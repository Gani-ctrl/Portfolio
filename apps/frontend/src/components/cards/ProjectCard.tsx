import { ArrowUpRight } from "lucide-react";
import { motion } from "motion/react";
import type { ProjectDto } from "@portfolio/shared-types";
import { STAGGER_ITEM_VARIANTS } from "@/components/animations/MotionPresets";
import { ProjectPreview } from "@/components/common/ProjectPreview";

interface ProjectCardProps {
  project: ProjectDto;
  onOpen: (project: ProjectDto) => void;
}

/**
 * Clean Editorial Project Card:
 * Prioritizes project preview image, title, concise caption, and Open CTA.
 */
export function ProjectCard({ project, onOpen }: ProjectCardProps) {
  return (
    <motion.article
      variants={STAGGER_ITEM_VARIANTS}
      className="surface-card group flex h-full flex-col justify-between overflow-hidden rounded-2xl p-4 text-center transition-all duration-200 hover:-translate-y-1 hover:border-[var(--border-strong)] hover:shadow-[var(--shadow-elevated)]"
    >
      <div>
        <ProjectPreview project={project} className="h-44 w-full" />

        <h3 className="mt-5 text-base font-semibold tracking-tight text-[var(--text-primary)]">
          {project.title}
        </h3>

        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
          {project.shortDescription}
        </p>
      </div>

      <div className="mt-5 flex justify-center pb-1">
        <button
          type="button"
          onClick={() => onOpen(project)}
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--surface-2)] px-4 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition-all duration-200 hover:bg-[var(--accent-gold)] hover:text-[var(--text-on-accent)]"
        >
          <span>Open</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </motion.article>
  );
}

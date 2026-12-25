import { ArrowUpRight, FolderKanban } from "lucide-react";
import { motion } from "motion/react";
import type { ProjectDto } from "@portfolio/shared-types";
import {
  SECTION_VIEWPORT,
  STAGGER_GRID_VARIANTS,
} from "@/components/animations/MotionPresets";
import { ProjectCard } from "@/components/cards/ProjectCard";
import { SectionHeader } from "@/components/common/SectionHeader";

interface ProjectsSectionProps {
  projects: ProjectDto[];
  onOpenProject: (project: ProjectDto) => void;
  onViewAll: () => void;
}

export function ProjectsSection({
  projects,
  onOpenProject,
  onViewAll,
}: ProjectsSectionProps) {
  const featured = projects.filter((p) => p.featured).slice(0, 4);

  return (
    <section id="projects" className="scroll-mt-20 py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="FEATURED WORKS"
          title="Projects"
          description="Selected projects demonstrating my development, design, and technical capabilities."
          icon={<FolderKanban className="h-4 w-4" />}
          action={
            <button
              type="button"
              onClick={onViewAll}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--accent-gold)] transition-colors hover:text-[var(--text-primary)]"
            >
              <span>View All Projects</span>
              <ArrowUpRight className="h-4 w-4" />
            </button>
          }
        />

        <motion.div
          variants={STAGGER_GRID_VARIANTS}
          initial="hidden"
          whileInView="visible"
          viewport={SECTION_VIEWPORT}
          className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4"
        >
          {featured.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              onOpen={onOpenProject}
            />
          ))}
        </motion.div>
      </div>
    </section>
  );
}

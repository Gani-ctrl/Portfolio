import { ArrowUpRight } from "lucide-react";
import { motion, useReducedMotion, useTransform, type MotionValue } from "motion/react";
import type { ProjectDto } from "@portfolio/shared-types";
import { ProjectPreview } from "@/components/common/ProjectPreview";
import {
  getCircularOffset,
  TIER_METRICS,
  type ViewportTier,
} from "./coverFlowMath";

export interface CoverFlowSlideProps {
  project: ProjectDto;
  index: number;
  total: number;
  virtualIndex: MotionValue<number>;
  isActive: boolean;
  tier: ViewportTier;
  onSelectCenter: (index: number) => void;
  onOpenProject: (project: ProjectDto) => void;
}

export function CoverFlowCard({
  project,
  index,
  total,
  virtualIndex,
  isActive,
  tier,
  onSelectCenter,
  onOpenProject,
}: CoverFlowSlideProps) {
  const metrics = TIER_METRICS[tier];
  const prefersReducedMotion = useReducedMotion();

  // Compute wrapped shortest offset dynamically from continuous virtualIndex MotionValue
  const wrappedOffset = useTransform(() =>
    getCircularOffset(index, virtualIndex.get(), total),
  );

  // Scale fade boundary strictly inside total / 2 so small lists (N=3..6) fade cleanly before wrapping across center
  const fadeLimit =
    total <= 2
      ? 0.92
      : Math.min(tier === "wide" || tier === "desktop" ? 2.85 : 2.35, total / 2 - 0.1);

  const x = useTransform(() => {
    const d = wrappedOffset.get();
    const abs = Math.abs(d);
    const sign = d < 0 ? -1 : 1;
    if (abs <= 1) return d * metrics.step1X;
    if (abs <= 2) {
      return sign * (metrics.step1X + (abs - 1) * (metrics.step2X - metrics.step1X));
    }
    const extra = Math.min(abs - 2, 1);
    return sign * (metrics.step2X + extra * (metrics.edgeX - metrics.step2X));
  });

  const scale = useTransform(() => {
    const abs = Math.abs(wrappedOffset.get());
    if (abs <= 1) return 1 - abs * 0.12;
    if (abs <= 2) return 0.88 - (abs - 1) * 0.18;
    return Math.max(0.6, 0.7 - Math.min(abs - 2, 1) * 0.1);
  });

  // Positive rotationY on immediate left (+8..+12deg) and negative rotationY on immediate right (-8..-12deg)
  const rotateY = useTransform(() => {
    if (prefersReducedMotion) return 0;
    const d = wrappedOffset.get();
    const abs = Math.abs(d);
    const sign = d < 0 ? -1 : 1;
    if (abs <= 1) return -d * metrics.angle1;
    if (abs <= 2) {
      return -sign * (metrics.angle1 + (abs - 1) * (metrics.angle2 - metrics.angle1));
    }
    return -sign * (metrics.angle2 + Math.min(abs - 2, 1) * 4);
  });

  const opacity = useTransform(() => {
    const abs = Math.abs(wrappedOffset.get());
    if (total === 2) {
      return abs <= 0.88 ? 1 - abs * 0.2 : 0;
    }
    if (total === 3) {
      if (abs <= 1.05) return 1 - abs * 0.12;
      if (abs >= fadeLimit) return 0;
      return Math.max(0, 0.87 * (1 - (abs - 1.05) / Math.max(0.1, fadeLimit - 1.05)));
    }
    if (abs <= 1) return 1 - abs * 0.08;
    if (abs <= 2) return 0.92 - (abs - 1) * 0.18;
    if (abs >= fadeLimit) return 0;
    return Math.max(0, 0.74 * (1 - (abs - 2) / Math.max(0.15, fadeLimit - 2)));
  });

  const zIndex = useTransform(() => {
    const abs = Math.abs(wrappedOffset.get());
    if (abs < 0.45) return 30;
    if (abs < 1.35) return 20;
    if (abs < 2.2) return 10;
    return 1;
  });

  const pointerEvents = useTransform(() =>
    Math.abs(wrappedOffset.get()) > Math.min(2.25, Math.max(1.2, total / 2 - 0.15))
      ? "none"
      : "auto",
  );

  return (
    <motion.article
      data-project-id={project.id}
      data-active={isActive ? "true" : "false"}
      onClick={() => {
        if (!isActive) {
          onSelectCenter(index);
        }
      }}
      style={{
        width: metrics.cardWidth,
        x,
        scale,
        rotateY,
        opacity,
        zIndex,
        pointerEvents,
        transformPerspective: 1200,
      }}
      className={`group absolute h-[336px] select-none overflow-hidden rounded-2xl border p-3.5 text-center transition-[border-color,box-shadow,background-color] duration-300 sm:h-[348px] sm:p-4 lg:h-[364px] xl:h-[370px] ${
        isActive
          ? "surface-card-gold cursor-default border-[var(--border-strong)] shadow-[var(--shadow-elevated),0_0_22px_-8px_var(--glow-gold)]"
          : "surface-card cursor-pointer border-[var(--border-medium)] shadow-[var(--shadow-card)] hover:border-[var(--border-strong)]"
      }`}
    >
      <div className="flex h-full flex-col justify-between">
        <div>
          <ProjectPreview project={project} className="h-36 w-full shrink-0 sm:h-[152px] lg:h-40 xl:h-44" />

          <h3 className="mt-3.5 truncate text-[15px] font-semibold tracking-tight text-[var(--text-primary)] xl:text-base">
            {project.title}
          </h3>

          <p className="mt-1.5 line-clamp-2 min-h-[2.125rem] text-xs leading-relaxed text-[var(--text-secondary)]">
            {project.shortDescription}
          </p>

          {project.technologies.length > 0 && (
            <div className="mt-2.5 flex flex-wrap items-center justify-center gap-1.5">
              {project.technologies.slice(0, 3).map((tech) => (
                <span
                  key={tech}
                  className="rounded-md border border-[var(--border-subtle)] bg-[var(--surface-2)]/85 px-2 py-0.5 text-[10px] font-medium text-[var(--text-secondary)]"
                >
                  {tech}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="mt-3 flex justify-center pb-0.5">
          <button
            type="button"
            tabIndex={isActive ? 0 : -1}
            onClick={(event) => {
              event.stopPropagation();
              onOpenProject(project);
            }}
            aria-label={`Open ${project.title}`}
            className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-semibold transition-all duration-200 ${
              isActive
                ? "border-[var(--border-strong)] bg-[var(--surface-2)] text-[var(--text-primary)] hover:bg-[var(--accent-gold)] hover:text-[var(--text-on-accent)]"
                : "border-[var(--border-subtle)] bg-[var(--surface-2)]/80 text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            }`}
          >
            <span>Open</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </motion.article>
  );
}

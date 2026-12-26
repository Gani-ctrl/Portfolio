import { useCallback, useEffect, useRef, useState } from "react";
import { FolderKanban } from "lucide-react";
import { animate, useMotionValue, useReducedMotion } from "motion/react";
import type { ProjectDto } from "@portfolio/shared-types";
import { SectionHeader } from "@/components/common/SectionHeader";
import { CoverFlowCard } from "./CoverFlowCard";
import {
  COVER_FLOW_SPRING,
  getCircularOffset,
  TIER_METRICS,
  useViewportTier,
} from "./coverFlowMath";

interface ProjectsSectionProps {
  projects: ProjectDto[];
  onOpenProject: (project: ProjectDto) => void;
}

const WHEEL_COOLDOWN_MS = 280;

export function ProjectsSection({
  projects,
  onOpenProject,
}: ProjectsSectionProps) {
  const publishedProjects = projects.filter((p) => p.isPublished !== false);
  const total = publishedProjects.length;

  const tier = useViewportTier();
  const prefersReducedMotion = useReducedMotion();

  const [activeIndex, setActiveIndex] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const virtualIndex = useMotionValue(0);
  const targetVirtualRef = useRef(0);
  const animControlsRef = useRef<ReturnType<typeof animate> | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const wheelLockUntilRef = useRef(0);

  const dragRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startY: number;
    startVirtual: number;
    lastX: number;
    lastTime: number;
    velocityX: number;
    lockedAxis: "x" | "y" | null;
    moved: boolean;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    startVirtual: 0,
    lastX: 0,
    lastTime: 0,
    velocityX: 0,
    lockedAxis: null,
    moved: false,
  });
  const suppressClickRef = useRef(false);

  const normalizeIndex = useCallback(
    (idx: number) => {
      if (total <= 0) return 0;
      return ((idx % total) + total) % total;
    },
    [total],
  );

  // Clamp indices gracefully when published project count changes via live updates
  useEffect(() => {
    if (total === 0) return;
    if (activeIndex >= total) {
      const clamped = 0;
      setActiveIndex(clamped);
      targetVirtualRef.current = clamped;
      virtualIndex.set(clamped);
    }
  }, [activeIndex, total, virtualIndex]);

  const animateToVirtual = useCallback(
    (nextVirtual: number) => {
      animControlsRef.current?.stop();
      targetVirtualRef.current = nextVirtual;
      setActiveIndex(normalizeIndex(Math.round(nextVirtual)));

      if (prefersReducedMotion) {
        virtualIndex.set(nextVirtual);
        return;
      }

      animControlsRef.current = animate(
        virtualIndex,
        nextVirtual,
        COVER_FLOW_SPRING,
      );
    },
    [normalizeIndex, prefersReducedMotion, virtualIndex],
  );

  const stepBy = useCallback(
    (delta: number) => {
      if (total <= 1) return;
      animateToVirtual(targetVirtualRef.current + delta);
    },
    [animateToVirtual, total],
  );

  const goToProjectIndex = useCallback(
    (targetIdx: number) => {
      if (total <= 1) return;
      const shortest = getCircularOffset(
        targetIdx,
        targetVirtualRef.current,
        total,
      );
      animateToVirtual(targetVirtualRef.current + shortest);
    },
    [animateToVirtual, total],
  );

  // Non-passive horizontal trackpad wheel handling so horizontal swipes move Cover Flow cleanly
  useEffect(() => {
    const el = stageRef.current;
    if (!el || total <= 1) return;

    const handleWheel = (event: WheelEvent) => {
      const absX = Math.abs(event.deltaX);
      const absY = Math.abs(event.deltaY);
      if (absX <= absY || absX < 10) return;

      event.preventDefault();
      const now = performance.now();
      if (now < wheelLockUntilRef.current) return;

      wheelLockUntilRef.current = now + WHEEL_COOLDOWN_MS;
      stepBy(event.deltaX > 0 ? 1 : -1);
    };

    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => el.removeEventListener("wheel", handleWheel);
  }, [stepBy, total]);

  const dragStridePx = Math.round(TIER_METRICS[tier].step1X * 0.72);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (total <= 1) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;

    animControlsRef.current?.stop();
    const now = performance.now();
    dragRef.current = {
      active: true,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startVirtual: virtualIndex.get(),
      lastX: event.clientX,
      lastTime: now,
      velocityX: 0,
      lockedAxis: event.pointerType === "mouse" ? "x" : null,
      moved: false,
    };
    suppressClickRef.current = false;
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const state = dragRef.current;
    if (!state.active || state.pointerId !== event.pointerId) return;

    const dx = event.clientX - state.startX;
    const dy = event.clientY - state.startY;

    if (!state.lockedAxis) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      state.lockedAxis = Math.abs(dx) >= Math.abs(dy) ? "x" : "y";
    }

    if (state.lockedAxis === "y") {
      return;
    }

    if (!state.moved && Math.abs(dx) > 6) {
      state.moved = true;
      suppressClickRef.current = true;
      setIsDragging(true);
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Ignore if pointer capture is unavailable in synthetic tests
      }
    }

    const now = performance.now();
    const dt = Math.max(8, now - state.lastTime);
    state.velocityX = (event.clientX - state.lastX) / dt;
    state.lastX = event.clientX;
    state.lastTime = now;

    if (state.moved) {
      virtualIndex.set(state.startVirtual - dx / dragStridePx);
    }
  };

  const endPointerDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    const state = dragRef.current;
    if (!state.active || state.pointerId !== event.pointerId) return;

    state.active = false;
    state.pointerId = null;
    setIsDragging(false);
    try {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    } catch {
      // Ignore if pointer was not captured
    }

    if (state.moved) {
      const current = virtualIndex.get();
      const flingBias = Math.abs(state.velocityX) > 0.38 ? -Math.sign(state.velocityX) * 0.28 : 0;
      const snapped = Math.round(current + flingBias);
      animateToVirtual(snapped);
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 0);
    }
  };

  const handleClickCapture = (event: React.MouseEvent<HTMLDivElement>) => {
    if (suppressClickRef.current) {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (total <= 1) return;
    if (event.key === "ArrowRight") {
      event.preventDefault();
      stepBy(1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      stepBy(-1);
    } else if (event.key === "Home") {
      event.preventDefault();
      goToProjectIndex(0);
    } else if (event.key === "End") {
      event.preventDefault();
      goToProjectIndex(total - 1);
    }
  };

  return (
    <section id="projects" className="scroll-mt-20 overflow-hidden py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="FEATURED WORKS"
          title="Projects"
          description="Selected projects demonstrating my development, design, and technical capabilities."
          icon={<FolderKanban className="h-4 w-4" />}
        />

        {total === 0 ? (
          <div className="surface-card rounded-2xl p-8 text-center text-sm text-[var(--text-secondary)]">
            No published projects available yet.
          </div>
        ) : (
          <div className="relative max-sm:-mx-4">
            {/* Restrained champagne-gold ground reflection below center card */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-6 mx-auto h-12 max-w-xs rounded-full opacity-35 blur-xl"
              style={{
                background:
                  "radial-gradient(ellipse at center, var(--glow-gold) 0%, transparent 72%)",
              }}
            />

            {/* Pure cursor/touch/trackpad-driven 3D Cover Flow Stage (no arrow buttons or dots) */}
            <div
              ref={stageRef}
              role="region"
              aria-roledescription="carousel"
              aria-label="Featured projects 3D carousel"
              tabIndex={0}
              onKeyDown={handleKeyDown}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={endPointerDrag}
              onPointerCancel={endPointerDrag}
              onDragStart={(event) => event.preventDefault()}
              onClickCapture={handleClickCapture}
              className={`relative mx-auto flex h-[374px] w-full items-center justify-center overflow-hidden touch-pan-y focus-visible:rounded-2xl focus-visible:outline-2 focus-visible:outline-[var(--accent-gold)] sm:h-[390px] lg:h-[408px] xl:h-[416px] ${
                total > 1
                  ? isDragging
                    ? "cursor-grabbing"
                    : "cursor-grab"
                  : ""
              }`}
            >
              {publishedProjects.map((project, index) => (
                <CoverFlowCard
                  key={project.id}
                  project={project}
                  index={index}
                  total={total}
                  virtualIndex={virtualIndex}
                  isActive={index === activeIndex}
                  tier={tier}
                  onSelectCenter={goToProjectIndex}
                  onOpenProject={onOpenProject}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, FolderKanban } from "lucide-react";
import { useReducedMotion } from "motion/react";
import type { ProjectDto, RoleResourceDto } from "@portfolio/shared-types";
import { RoleResourceCard } from "@/components/cards/RoleResourceCard";

interface RoleProjectsCarouselProps {
  roleId: string;
  roleTitle: string;
  items: Array<{
    resource: RoleResourceDto;
    project: ProjectDto;
  }>;
  onOpenProject: (project: ProjectDto) => void;
}

/**
 * Bounded horizontal carousel for Role-assigned Projects.
 * Desktop layout frames 2 complete project cards + a visible slice of card #3
 * whenever 3+ projects exist, communicating horizontal overflow without
 * expanding the parent Role Details container vertically.
 */
export function RoleProjectsCarousel({
  roleId,
  roleTitle,
  items,
  onOpenProject,
}: RoleProjectsCarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const pointerStateRef = useRef({
    active: false,
    startX: 0,
    startScrollLeft: 0,
    moved: false,
  });
  const suppressClickRef = useRef(false);
  const prefersReducedMotion = useReducedMotion();

  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const syncScrollBounds = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    setCanScrollLeft(el.scrollLeft > 2);
    setCanScrollRight(el.scrollLeft < maxScroll - 2);
  }, []);

  // Reset horizontal offset cleanly when switching roles or items change
  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollLeft = 0;
    syncScrollBounds();
  }, [roleId, items.length, syncScrollBounds]);

  // Keep prev/next button states synced across resize/layout shifts
  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;

    syncScrollBounds();
    const observer = new ResizeObserver(() => {
      syncScrollBounds();
    });
    observer.observe(el);

    return () => observer.disconnect();
  }, [items.length, syncScrollBounds]);

  // Translate mouse-wheel vertical movement over the carousel into horizontal scrolling
  // and guard horizontal trackpad swipes against unintended vertical page scroll.
  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;

    const handleWheel = (event: WheelEvent) => {
      const maxScroll = el.scrollWidth - el.clientWidth;
      if (maxScroll <= 2) return;

      const absX = Math.abs(event.deltaX);
      const absY = Math.abs(event.deltaY);
      const delta = absX >= absY ? event.deltaX : event.deltaY;
      if (Math.abs(delta) < 0.5) return;

      // Always keep horizontal trackpad gestures inside the carousel
      if (absX > absY) {
        event.preventDefault();
        el.scrollLeft += event.deltaX;
        return;
      }

      // Convert vertical wheel over carousel into horizontal movement within bounds
      const movingRight = delta > 0 && el.scrollLeft < maxScroll - 1;
      const movingLeft = delta < 0 && el.scrollLeft > 1;
      if (movingRight || movingLeft) {
        event.preventDefault();
        el.scrollLeft += delta;
      }
    };

    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => el.removeEventListener("wheel", handleWheel);
  }, [items.length]);

  const scrollByCardInterval = (direction: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;

    const firstCard = el.firstElementChild as HTMLElement | null;
    const gapPx = 16; // matches gap-4
    const cardStep = firstCard
      ? firstCard.getBoundingClientRect().width + gapPx
      : Math.max(260, el.clientWidth * 0.48);

    el.scrollBy({
      left: direction * cardStep,
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    // Let touch devices use native swipe momentum
    if (event.pointerType !== "mouse" || event.button !== 0) return;

    const el = trackRef.current;
    if (!el || el.scrollWidth <= el.clientWidth + 2) return;

    pointerStateRef.current = {
      active: true,
      startX: event.clientX,
      startScrollLeft: el.scrollLeft,
      moved: false,
    };
    suppressClickRef.current = false;
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const state = pointerStateRef.current;
    const el = trackRef.current;
    if (!state.active || !el) return;

    const deltaX = event.clientX - state.startX;
    if (!state.moved && Math.abs(deltaX) > 6) {
      state.moved = true;
      suppressClickRef.current = true;
      setIsDragging(true);
    }

    if (state.moved) {
      el.scrollLeft = state.startScrollLeft - deltaX;
    }
  };

  const endMouseDrag = () => {
    if (!pointerStateRef.current.active) return;
    pointerStateRef.current.active = false;
    setIsDragging(false);
    window.setTimeout(() => {
      suppressClickRef.current = false;
    }, 0);
  };

  const handleClickCapture = (event: React.MouseEvent<HTMLDivElement>) => {
    if (suppressClickRef.current) {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  const hasOverflow = canScrollLeft || canScrollRight;
  const cardWidthClass =
    items.length <= 2
      ? "w-[84%] sm:w-[calc((100%-16px)/2)] lg:w-[calc((100%-16px)/2)]"
      : "w-[84%] sm:w-[calc((100%-24px)/1.75)] md:w-[calc((100%-32px)/2.16)] lg:w-[calc((100%-32px)/2.16)]";

  return (
    <section aria-label={`${roleTitle} projects`} className="shrink-0">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[var(--text-primary)] uppercase">
          <FolderKanban
            className="h-4 w-4 text-[var(--accent-gold)]"
            aria-hidden="true"
          />
          <span>Projects</span>
        </div>

        {(hasOverflow || items.length > 2) && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => scrollByCardInterval(-1)}
              disabled={!canScrollLeft}
              aria-label="Scroll projects left"
              className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--surface-2)]/85 text-[var(--text-secondary)] transition-all duration-200 hover:border-[var(--border-strong)] hover:text-[var(--accent-gold)] disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-[var(--border-subtle)] disabled:hover:text-[var(--text-secondary)]"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => scrollByCardInterval(1)}
              disabled={!canScrollRight}
              aria-label="Scroll projects right"
              className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--surface-2)]/85 text-[var(--text-secondary)] transition-all duration-200 hover:border-[var(--border-strong)] hover:text-[var(--accent-gold)] disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-[var(--border-subtle)] disabled:hover:text-[var(--text-secondary)]"
            >
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      <div className="relative mt-2.5">
        <div
          ref={trackRef}
          onScroll={syncScrollBounds}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={endMouseDrag}
          onPointerLeave={endMouseDrag}
          onPointerCancel={endMouseDrag}
          onDragStart={(event) => event.preventDefault()}
          onClickCapture={handleClickCapture}
          tabIndex={0}
          role="region"
          aria-roledescription="carousel"
          aria-label={`${roleTitle} project cards`}
          className={`carousel-scrollbar-hidden flex flex-nowrap items-stretch gap-4 overflow-x-auto overflow-y-hidden touch-pan-x pb-0.5 focus-visible:outline-2 focus-visible:outline-[var(--accent-gold)] ${
            isDragging
              ? "cursor-grabbing select-none"
              : items.length > 2
                ? "cursor-grab"
                : ""
          }`}
        >
          {items.map(({ resource, project }) => (
            <div key={resource.id} className={`shrink-0 ${cardWidthClass}`}>
              <RoleResourceCard
                resource={resource}
                project={project}
                onOpenProject={onOpenProject}
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

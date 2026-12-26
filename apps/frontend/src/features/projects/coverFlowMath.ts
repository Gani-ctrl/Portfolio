import { useEffect, useState } from "react";

export type ViewportTier = "wide" | "desktop" | "tablet" | "mobile";

/**
 * Calibrated non-overlapping 3D Cover Flow spacing across screen widths.
 * Offsets account for rendered card width + rotation projection so adjacent
 * cards maintain a clear horizontal gap and distinct borders/shadows.
 */
export const TIER_METRICS: Record<
  ViewportTier,
  {
    cardWidth: number;
    step1X: number;
    step2X: number;
    edgeX: number;
    angle1: number;
    angle2: number;
  }
> = {
  wide: {
    cardWidth: 328,
    step1X: 340,
    step2X: 636,
    edgeX: 880,
    angle1: 10,
    angle2: 16,
  },
  desktop: {
    cardWidth: 310,
    step1X: 322,
    step2X: 604,
    edgeX: 840,
    angle1: 10,
    angle2: 15,
  },
  tablet: {
    cardWidth: 286,
    step1X: 299,
    step2X: 564,
    edgeX: 785,
    angle1: 9,
    angle2: 14,
  },
  mobile: {
    cardWidth: 242,
    step1X: 250,
    step2X: 479,
    edgeX: 680,
    angle1: 6,
    angle2: 10,
  },
};

// Near-critically damped spring (zeta ≈ 0.98) for coordinated acceleration & clean settle without bounce
export const COVER_FLOW_SPRING = {
  type: "spring" as const,
  stiffness: 220,
  damping: 29,
  mass: 1.0,
};

function resolveTier(width: number): ViewportTier {
  if (width < 640) return "mobile";
  if (width < 1024) return "tablet";
  if (width < 1280) return "desktop";
  return "wide";
}

export function useViewportTier(): ViewportTier {
  const [tier, setTier] = useState<ViewportTier>(() =>
    typeof window === "undefined" ? "wide" : resolveTier(window.innerWidth),
  );

  useEffect(() => {
    const update = () => setTier(resolveTier(window.innerWidth));
    window.addEventListener("resize", update, { passive: true });
    return () => window.removeEventListener("resize", update);
  }, []);

  return tier;
}

/**
 * Signed continuous shortest-path offset in [-total / 2, total / 2).
 */
export function getCircularOffset(
  index: number,
  current: number,
  total: number,
): number {
  if (total <= 1) return 0;
  let diff = (((index - current) % total) + total) % total;
  if (diff >= total / 2) diff -= total;
  return diff;
}

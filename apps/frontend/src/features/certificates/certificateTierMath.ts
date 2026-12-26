export const CERT_TIER_METRICS = {
  cardHeight: 92,
  step1Y: 82,
  step2Y: 138,
  edgeY: 184,
  angle1: 26,
  angle2: 46,
  perspective: 920,
} as const;

export const CERT_TIER_SPRING = {
  type: "spring" as const,
  stiffness: 230,
  damping: 29,
  mass: 0.95,
};

/**
 * Signed continuous shortest-path circular offset in [-total / 2, total / 2).
 */
export function getVerticalCircularOffset(
  index: number,
  current: number,
  total: number,
): number {
  if (total <= 1) return 0;
  let diff = (((index - current) % total) + total) % total;
  if (diff >= total / 2) diff -= total;
  return diff;
}

/**
 * Splits published certificates across 3 balanced round-robin columns
 * without losing or duplicating any record regardless of total count.
 */
export function distributeIntoThreeTiers<T>(items: T[]): [T[], T[], T[]] {
  const columns: [T[], T[], T[]] = [[], [], []];
  for (let i = 0; i < items.length; i++) {
    columns[i % 3].push(items[i]);
  }
  return columns;
}

/**
 * Evaluates a point along the quadratic curved progress arc beneath each column.
 */
export function getArcDotPosition(activeIndex: number, total: number): {
  cx: number;
  cy: number;
} {
  const t =
    total <= 1
      ? 0.5
      : 0.14 + (activeIndex / Math.max(1, total - 1)) * 0.72;
  const inv = 1 - t;
  const cx = inv * inv * 18 + 2 * inv * t * 110 + t * t * 202;
  const cy = inv * inv * 6 + 2 * inv * t * 20 + t * t * 6;
  return { cx, cy };
}

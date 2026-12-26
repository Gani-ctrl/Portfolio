import { useReducedMotion } from "motion/react";

interface RoleMarqueeTaglineProps {
  titles: string[];
}

function RoleSequence({
  titles,
  trailingSeparator,
}: {
  titles: string[];
  trailingSeparator: boolean;
}) {
  return (
    <div className="flex shrink-0 items-center">
      {titles.map((title, idx) => {
        const showSeparator = trailingSeparator || idx < titles.length - 1;
        return (
          <span
            key={`${title}-${idx}`}
            className="inline-flex shrink-0 items-center whitespace-nowrap"
          >
            <span className="text-[15px] font-medium tracking-[0.015em] text-[var(--text-primary)]/95 sm:text-[17px]">
              {title}
            </span>
            {showSeparator && (
              <span
                aria-hidden="true"
                className="mx-3.5 text-sm font-normal text-[var(--accent-gold)] select-none sm:mx-4 sm:text-base"
              >
                |
              </span>
            )}
          </span>
        );
      })}
    </div>
  );
}

export function RoleMarqueeTagline({ titles }: RoleMarqueeTaglineProps) {
  const prefersReducedMotion = useReducedMotion();
  const cleanTitles =
    titles.length > 0
      ? titles
      : ["Developer", "Designer", "Technology Enthusiast"];

  // Repeat sequence per track half so wide desktop viewports stay seamlessly filled
  const repeatedHalf = [...cleanTitles, ...cleanTitles];

  return (
    <div
      className="group relative mt-5 max-w-full sm:max-w-[560px]"
      data-testid="hero-role-marquee"
    >
      {/* Clean single accessible reading for assistive technology */}
      <p className="sr-only">{cleanTitles.join(" | ")}</p>

      {prefersReducedMotion ? (
        <div
          aria-hidden="true"
          className="flex flex-wrap items-center gap-y-1.5 py-1"
        >
          <RoleSequence titles={cleanTitles} trailingSeparator={false} />
        </div>
      ) : (
        <div
          aria-hidden="true"
          className="relative overflow-hidden py-1"
          style={{
            maskImage:
              "linear-gradient(to right, transparent 0%, #000 3%, #000 91%, transparent 100%)",
            WebkitMaskImage:
              "linear-gradient(to right, transparent 0%, #000 3%, #000 91%, transparent 100%)",
          }}
        >
          <div className="hero-marquee-track flex w-max items-center group-hover:[animation-play-state:paused]">
            <RoleSequence titles={repeatedHalf} trailingSeparator />
            <RoleSequence titles={repeatedHalf} trailingSeparator />
          </div>
        </div>
      )}

      {/* Subtle warm champagne-gold horizon streak beneath the continuous tagline */}
      <div className="relative mt-2 h-px w-full overflow-visible" aria-hidden="true">
        <div
          className="h-px w-full"
          style={{
            background:
              "linear-gradient(90deg, transparent 0%, var(--accent-gold) 28%, var(--accent-gold-soft) 64%, transparent 100%)",
            opacity: 0.55,
          }}
        />
        <div
          className="pointer-events-none -mt-[2px] h-[5px] w-4/5 blur-[5px]"
          style={{
            background:
              "linear-gradient(90deg, transparent 0%, var(--accent-gold) 35%, transparent 100%)",
            opacity: 0.42,
          }}
        />
      </div>
    </div>
  );
}

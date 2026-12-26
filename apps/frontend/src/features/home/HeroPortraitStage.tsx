import { useState } from "react";
import { UserRound } from "lucide-react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useTransform,
  type MotionValue,
} from "motion/react";
import { MOTION_EASE_OUT } from "@/components/animations/MotionPresets";

interface HeroPortraitStageProps {
  portraitUrl: string | null;
  portraitAlt: string;
  fullName: string;
  pointerX: MotionValue<number>;
  pointerY: MotionValue<number>;
}

export function HeroPortraitStage({
  portraitUrl,
  portraitAlt,
  fullName,
  pointerX,
  pointerY,
}: HeroPortraitStageProps) {
  const prefersReducedMotion = useReducedMotion();
  const [isHovered, setIsHovered] = useState(false);
  const [shimmerKey, setShimmerKey] = useState(0);

  // Subtle multi-depth pointer parallax (never distorting face proportions)
  const glowX = useTransform(pointerX, [-1, 1], [-12, 12]);
  const glowY = useTransform(pointerY, [-1, 1], [-9, 9]);
  const circleX = useTransform(pointerX, [-1, 1], [5, -5]);
  const circleY = useTransform(pointerY, [-1, 1], [4, -4]);

  const activeScale = isHovered && !prefersReducedMotion ? 1.012 : 1;
  const imageScale = isHovered && !prefersReducedMotion ? 1.035 : 1;

  return (
    <div
      data-testid="hero-portrait-stage"
      className="relative mx-auto flex w-full items-center justify-center py-4 lg:py-0"
    >
      {/* Subtle outer atmospheric radial glow behind circle */}
      <motion.div
        aria-hidden="true"
        style={prefersReducedMotion ? undefined : { x: glowX, y: glowY }}
        animate={{
          opacity: isHovered && !prefersReducedMotion ? 0.88 : 0.56,
          scale: isHovered && !prefersReducedMotion ? 1.06 : 1,
        }}
        transition={{ duration: 0.45, ease: MOTION_EASE_OUT }}
        className="pointer-events-none absolute h-[320px] w-[320px] rounded-full blur-3xl sm:h-[400px] sm:w-[400px] lg:h-[440px] lg:w-[440px]"
      >
        <div
          className="h-full w-full rounded-full"
          style={{
            background:
              "radial-gradient(circle at 50% 48%, var(--glow-gold) 0%, var(--glow-blue) 42%, transparent 70%)",
          }}
        />
      </motion.div>

      {/* Pure Circular Glassmorphism Container (no outer box or decorative cards) */}
      <motion.div
        data-testid="hero-portrait-circle"
        initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: activeScale }}
        transition={{ duration: 0.48, ease: MOTION_EASE_OUT }}
        style={prefersReducedMotion ? undefined : { x: circleX, y: circleY }}
        onHoverStart={() => {
          setIsHovered(true);
          setShimmerKey((prev) => prev + 1);
        }}
        onHoverEnd={() => setIsHovered(false)}
        className="relative h-[268px] w-[268px] rounded-full p-[8px] shadow-[var(--shadow-elevated)] backdrop-blur-md sm:h-[330px] sm:w-[330px] lg:h-[380px] lg:w-[380px]"
      >
        {/* Outer translucent glass collar */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-full border border-[var(--accent-gold)]/45 transition-colors duration-300"
          style={{
            background: "var(--portrait-ring-bg)",
            boxShadow: "var(--portrait-ring-highlight)",
          }}
        />

        {/* Subtle luminous accent border halo on hover */}
        <motion.div
          aria-hidden="true"
          animate={{
            opacity: isHovered && !prefersReducedMotion ? 0.9 : 0,
            scale: isHovered && !prefersReducedMotion ? 1.015 : 0.99,
          }}
          transition={{ duration: 0.35, ease: MOTION_EASE_OUT }}
          className="pointer-events-none absolute -inset-[1px] rounded-full border border-[var(--accent-gold)]/75"
          style={{
            boxShadow: "var(--portrait-halo-shadow)",
          }}
        />

        {/* Clean circular photo mask (`border-radius: 50%`) */}
        <div className="relative h-full w-full overflow-hidden rounded-full border border-[var(--accent-gold)]/35 bg-[var(--bg-deep-navy)]">
          {portraitUrl ? (
            <motion.img
              src={portraitUrl}
              alt={portraitAlt || fullName}
              loading="eager"
              decoding="async"
              fetchPriority="high"
              data-testid="hero-portrait-image"
              animate={{ scale: imageScale }}
              transition={{ duration: 0.48, ease: MOTION_EASE_OUT }}
              className="h-full w-full rounded-full object-cover object-[50%_18%] select-none will-change-transform"
            />
          ) : (
            <div
              data-testid="hero-portrait-placeholder"
              className="flex h-full w-full flex-col items-center justify-center rounded-full text-center text-[var(--accent-gold)]"
            >
              <UserRound className="h-14 w-14 opacity-75" />
            </div>
          )}

          {/* Subtle optical top glass specular reflection */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full transition-opacity duration-300"
            style={{
              background:
                "radial-gradient(110% 65% at 28% 8%, rgba(255, 255, 255, 0.16) 0%, rgba(255, 255, 255, 0.03) 34%, transparent 58%)",
              boxShadow: "inset 0 0 0 1px rgba(255, 255, 255, 0.12)",
              opacity: isHovered ? 0.92 : 0.65,
            }}
          />

          {/* Travelling diagonal glass reflection shimmer on hover */}
          <AnimatePresence>
            {isHovered && !prefersReducedMotion && (
              <motion.div
                key={shimmerKey}
                aria-hidden="true"
                initial={{ x: "-150%", opacity: 0 }}
                animate={{
                  x: "260%",
                  opacity: [0, 0.85, 0.85, 0],
                }}
                exit={{ opacity: 0 }}
                transition={{
                  duration: 0.92,
                  ease: MOTION_EASE_OUT,
                }}
                className="pointer-events-none absolute -inset-y-8 w-[46%] rotate-[22deg]"
                style={{
                  background: "var(--portrait-shimmer)",
                }}
              />
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}

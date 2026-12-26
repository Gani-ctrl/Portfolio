import type { PointerEvent } from "react";
import { ArrowDown, FileText } from "lucide-react";
import { motion, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import type { HeroContent } from "@portfolio/shared-types";
import { BASE_TRANSITION, MOTION_EASE_OUT } from "@/components/animations/MotionPresets";
import { HeroPortraitStage } from "./HeroPortraitStage";
import { RoleMarqueeTagline } from "./RoleMarqueeTagline";

interface HeroSectionProps {
  hero: HeroContent;
  portraitUrl: string | null;
  resumeUrl: string;
  showResume?: boolean;
  resumeFileName?: string | null;
}

function splitHeroName(fullName: string): {
  primaryName: string;
  accentName: string | null;
} {
  const trimmed = fullName.trim();
  const parts = trimmed.split(/\s+/).filter(Boolean);
  if (parts.length < 2) {
    return { primaryName: trimmed || "Dasari Tirumala Ganesh", accentName: null };
  }
  return {
    primaryName: parts.slice(0, -1).join(" "),
    accentName: parts[parts.length - 1],
  };
}

export function HeroSection({
  hero,
  portraitUrl,
  resumeUrl,
  showResume = true,
  resumeFileName,
}: HeroSectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const rawPointerX = useMotionValue(0);
  const rawPointerY = useMotionValue(0);
  const pointerX = useSpring(rawPointerX, { stiffness: 95, damping: 24, mass: 0.5 });
  const pointerY = useSpring(rawPointerY, { stiffness: 95, damping: 24, mass: 0.5 });

  const handlePointerMove = (e: PointerEvent<HTMLElement>) => {
    if (prefersReducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    rawPointerX.set(Math.max(-1, Math.min(1, nx)));
    rawPointerY.set(Math.max(-1, Math.min(1, ny)));
  };

  const handlePointerLeave = () => {
    rawPointerX.set(0);
    rawPointerY.set(0);
  };

  const scrollToRoles = () => {
    const el = document.getElementById("roles");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const { primaryName, accentName } = splitHeroName(hero.fullName);

  return (
    <section
      id="home"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative flex min-h-[calc(100vh-4rem)] items-center overflow-hidden pt-8 pb-14 sm:pt-12 sm:pb-16 lg:min-h-[min(740px,calc(100vh-4rem))] lg:pt-10 lg:pb-14"
    >
      {/* Subtle controlled ambient radial lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 left-1/4 h-96 w-96 rounded-full opacity-50 blur-3xl"
        style={{
          background:
            "radial-gradient(circle, var(--glow-gold) 0%, transparent 72%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-14 right-1/6 h-80 w-80 rounded-full opacity-40 blur-3xl"
        style={{
          background:
            "radial-gradient(circle, var(--glow-blue) 0%, transparent 74%)",
        }}
      />

      <div className="relative mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-8 lg:px-8">
        {/* Left Editorial Introduction */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={BASE_TRANSITION}
          className="lg:col-span-6"
        >
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: MOTION_EASE_OUT }}
            className="inline-flex items-center gap-3"
          >
            <span className="font-mono-code text-xs font-medium tracking-[0.26em] text-[var(--accent-gold)] uppercase">
              {hero.greeting}
            </span>
            <span
              className="h-px w-16 bg-gradient-to-r from-[var(--accent-gold)]/85 to-transparent"
              aria-hidden="true"
            />
          </motion.div>

          <motion.h1
            initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.48, delay: 0.06, ease: MOTION_EASE_OUT }}
            className="mt-4 tracking-tight"
          >
            <span className="block text-4xl leading-[1.06] font-bold text-[var(--text-primary)] sm:text-5xl lg:text-[3.45rem]">
              {primaryName}
            </span>
            {accentName && (
              <span className="mt-1 block text-4xl leading-[1.05] font-bold italic text-[var(--accent-gold)] sm:text-5xl lg:text-[3.65rem]">
                {accentName}
              </span>
            )}
          </motion.h1>

          {/* Continuous horizontally flowing professional role tagline (no pills/boxes) */}
          <RoleMarqueeTagline titles={hero.titles} />

          <p className="mt-6 max-w-lg text-[15px] leading-relaxed text-[var(--text-secondary)] sm:text-base">
            {hero.summary}
          </p>

          {/* Strictly two balanced CTAs: Explore My Roles + Resume */}
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <motion.button
              type="button"
              onClick={scrollToRoles}
              whileHover={prefersReducedMotion ? undefined : { y: -2 }}
              whileTap={prefersReducedMotion ? undefined : { scale: 0.985 }}
              style={{
                background: "var(--gradient-accent-btn)",
              }}
              className="group inline-flex items-center gap-2.5 rounded-full px-7 py-3.5 text-sm font-semibold text-[var(--text-on-accent)] shadow-[var(--shadow-accent-btn)] transition-shadow duration-200 hover:shadow-[var(--shadow-accent-btn-hover)]"
            >
              <span>{hero.exploreRolesLabel}</span>
              <ArrowDown className="h-4 w-4 transition-transform duration-200 group-hover:translate-y-0.5" />
            </motion.button>

            {showResume && (
              <motion.a
                href={resumeUrl}
                target="_blank"
                rel="noreferrer"
                download={resumeFileName || "Dasari_Tirumala_Ganesh_Resume.pdf"}
                whileHover={prefersReducedMotion ? undefined : { y: -2 }}
                whileTap={prefersReducedMotion ? undefined : { scale: 0.985 }}
                className="inline-flex items-center gap-2.5 rounded-full border border-[var(--accent-gold)]/55 bg-transparent px-7 py-3.5 text-sm font-semibold text-[var(--text-primary)] transition-colors duration-200 hover:border-[var(--accent-gold)] hover:bg-[var(--accent-gold)]/10"
              >
                <FileText className="h-4 w-4 text-[var(--accent-gold)]" />
                <span>{hero.resumeLabel}</span>
              </motion.a>
            )}
          </div>
        </motion.div>

        {/* Right Open Transparent Portrait + Champagne-Gold Geometric Depth */}
        <div className="lg:col-span-6">
          <HeroPortraitStage
            portraitUrl={portraitUrl}
            portraitAlt={hero.portraitAlt}
            fullName={hero.fullName}
            pointerX={pointerX}
            pointerY={pointerY}
          />
        </div>
      </div>
    </section>
  );
}

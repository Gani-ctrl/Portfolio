import { ArrowDown, ArrowRight, FileDown, UserRound } from "lucide-react";
import { motion } from "motion/react";
import type { HeroContent } from "@portfolio/shared-types";
import { BASE_TRANSITION } from "@/components/animations/MotionPresets";

interface HeroSectionProps {
  hero: HeroContent;
  portraitUrl: string | null;
  resumeUrl: string;
}

export function HeroSection({ hero, portraitUrl, resumeUrl }: HeroSectionProps) {
  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <section
      id="home"
      className="relative overflow-hidden pt-12 pb-20 sm:pt-16 sm:pb-24 lg:pt-20 lg:pb-28"
    >
      {/* Subtle controlled ambient radial lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/4 h-96 w-96 rounded-full opacity-55 blur-3xl"
        style={{
          background:
            "radial-gradient(circle, var(--glow-gold) 0%, transparent 70%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-16 right-1/6 h-80 w-80 rounded-full opacity-50 blur-3xl"
        style={{
          background:
            "radial-gradient(circle, var(--glow-blue) 0%, transparent 72%)",
        }}
      />

      <div className="relative mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8">
        {/* Left Editorial Introduction */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={BASE_TRANSITION}
          className="lg:col-span-7"
        >
          <div className="inline-flex items-center gap-2.5">
            <span className="font-mono-code text-xs font-medium tracking-[0.24em] text-[var(--accent-gold)] uppercase">
              {hero.greeting}
            </span>
            <span
              className="h-px w-12 bg-gradient-to-r from-[var(--accent-gold)] to-transparent"
              aria-hidden="true"
            />
          </div>

          <h1 className="mt-4 text-4xl leading-[1.1] font-bold tracking-tight text-[var(--text-primary)] sm:text-5xl lg:text-6xl">
            {hero.fullName}
          </h1>

          <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-base font-medium text-[var(--accent-gold)] sm:text-lg">
            {hero.titles.map((title, index) => (
              <span key={title} className="inline-flex items-center gap-3">
                <span>{title}</span>
                {index < hero.titles.length - 1 && (
                  <span
                    className="text-[var(--text-muted)]"
                    aria-hidden="true"
                  >
                    |
                  </span>
                )}
              </span>
            ))}
          </p>

          <p className="mt-6 max-w-xl text-base leading-relaxed text-[var(--text-secondary)]">
            {hero.summary}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <button
              type="button"
              onClick={() => scrollToSection("roles")}
              className="inline-flex items-center gap-2 rounded-full bg-[var(--accent-gold)] px-6 py-3 text-sm font-semibold text-[var(--text-on-accent)] shadow-[var(--shadow-card)] transition-transform duration-200 hover:-translate-y-0.5 hover:brightness-105"
            >
              <span>{hero.exploreRolesLabel}</span>
              <ArrowDown className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => scrollToSection("projects")}
              className="inline-flex items-center gap-2 rounded-full border border-[var(--border-medium)] bg-[var(--surface-1)] px-5 py-3 text-sm font-semibold text-[var(--text-primary)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--border-strong)]"
            >
              <span>{hero.viewProjectsLabel}</span>
              <ArrowRight className="h-4 w-4" />
            </button>

            <a
              href={resumeUrl}
              target="_blank"
              rel="noreferrer"
              download="Dasari_Tirumala_Ganesh_Resume.pdf"
              className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-transparent px-4 py-3 text-sm font-medium text-[var(--text-secondary)] transition-colors duration-200 hover:border-[var(--border-strong)] hover:text-[var(--accent-gold)]"
            >
              <FileDown className="h-4 w-4" />
              <span>{hero.resumeLabel}</span>
            </a>
          </div>
        </motion.div>

        {/* Right Portrait Composition */}
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ ...BASE_TRANSITION, delay: 0.1 }}
          className="relative mx-auto w-full max-w-md lg:col-span-5"
        >
          <div
            aria-hidden="true"
            className="absolute -inset-4 rounded-[32px] border border-[var(--border-subtle)] bg-[var(--surface-1)]/40 -rotate-3"
          />

          <div
            className="relative overflow-hidden rounded-[28px] border border-[var(--border-strong)] p-3 shadow-[var(--shadow-elevated)]"
            style={{ background: "var(--gradient-portrait-frame)" }}
          >
            {/* Subtle orbital light ring */}
            <svg
              viewBox="0 0 400 440"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full opacity-55"
            >
              <ellipse
                cx="200"
                cy="225"
                rx="172"
                ry="110"
                transform="rotate(-14 200 225)"
                fill="none"
                stroke="var(--accent-gold)"
                strokeOpacity="0.35"
                strokeWidth="1.2"
              />
              <ellipse
                cx="200"
                cy="225"
                rx="162"
                ry="95"
                transform="rotate(11 200 225)"
                fill="none"
                stroke="var(--accent-blue)"
                strokeOpacity="0.28"
                strokeWidth="1.1"
              />
            </svg>

            <div className="relative aspect-[4/4.6] w-full overflow-hidden rounded-[20px] bg-[var(--bg-deep-navy)]">
              {portraitUrl ? (
                <img
                  src={portraitUrl}
                  alt={hero.portraitAlt}
                  className="h-full w-full object-cover object-top"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center px-6 text-center">
                  <div className="flex h-20 w-20 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--surface-1)] text-[var(--accent-gold)]">
                    <UserRound className="h-9 w-9" />
                  </div>
                  <p className="mt-5 text-sm font-semibold text-[var(--text-primary)]">
                    {hero.fullName}
                  </p>
                  <p className="mt-1.5 max-w-[230px] text-xs leading-relaxed text-[var(--text-muted)]">
                    Portrait slot ready for your verified photograph via{" "}
                    <code className="font-mono-code text-[11px] text-[var(--accent-gold)]">
                      profile-assets
                    </code>
                    .
                  </p>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

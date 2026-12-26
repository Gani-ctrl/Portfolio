import { useState } from "react";
import { ArrowUpRight, MessageSquare } from "lucide-react";
import { motion } from "motion/react";
import type { SocialLinkDto } from "@portfolio/shared-types";
import {
  SECTION_REVEAL_VARIANTS,
  SECTION_VIEWPORT,
} from "@/components/animations/MotionPresets";
import {
  SocialBrandIcon,
  type SocialBrandKey,
} from "@/components/common/SocialBrandIcons";
import { ContactForm } from "@/components/forms/ContactForm";

interface ContactSectionProps {
  email: string;
  resumeUrl?: string;
  resumeFileName?: string | null;
  showResume?: boolean;
  socialLinks: SocialLinkDto[];
}

export function ContactSection({ email, socialLinks }: ContactSectionProps) {
  const [configNotice, setConfigNotice] = useState<string | null>(null);

  const findUrl = (id: SocialBrandKey, defaultUrl: string | null = null) => {
    const match = socialLinks.find((s) => s.id === id && s.isPublished !== false);
    const trimmed = match?.url?.trim();
    return trimmed && trimmed.length > 0 ? trimmed : defaultUrl;
  };

  const envDiscordUrl =
    (import.meta.env.VITE_DISCORD_URL as string | undefined)?.trim() || null;

  const platforms: Array<{
    key: SocialBrandKey;
    label: string;
    url: string | null;
  }> = [
    {
      key: "instagram",
      label: "Instagram",
      url: findUrl("instagram", "https://www.instagram.com/__ganesh_0418/"),
    },
    {
      key: "linkedin",
      label: "LinkedIn",
      url: findUrl(
        "linkedin",
        "https://www.linkedin.com/in/tirumala-ganesh-dasari-648512297/",
      ),
    },
    {
      key: "github",
      label: "GitHub",
      url: findUrl("github", "https://github.com/Gani-ctrl"),
    },
    {
      key: "discord",
      label: "Discord",
      url: findUrl("discord", envDiscordUrl),
    },
  ];

  return (
    <section
      id="contact"
      className="relative scroll-mt-20 overflow-hidden py-16 pb-20 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-start lg:gap-14">
          {/* LEFT COLUMN: Introduction + Clean 2x2 Social Grid */}
          <motion.div
            variants={SECTION_REVEAL_VARIANTS}
            initial="hidden"
            whileInView="visible"
            viewport={SECTION_VIEWPORT}
            className="lg:col-span-5"
          >
            <div className="mb-4 flex items-center gap-2.5">
              <MessageSquare
                className="h-3.5 w-3.5 text-[var(--accent-gold)]"
                aria-hidden="true"
              />
              <span className="font-mono-code text-[11px] font-medium tracking-[0.22em] text-[var(--accent-gold)] uppercase">
                CONNECT WITH ME
              </span>
              <span
                className="h-px w-14 bg-gradient-to-r from-[var(--accent-gold)]/70 to-transparent"
                aria-hidden="true"
              />
            </div>

            <h2 className="text-3xl leading-[1.14] font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl lg:text-[40px]">
              Let&apos;s Collaborate and Create Something Meaningful.
            </h2>

            <p className="mt-4 text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
              Have a project, opportunity, or idea in mind? I&apos;d love to hear from you.
            </p>

            {/* 2 x 2 Crosshair Grid — transparent logos directly on background */}
            <div
              className="relative mt-10 grid grid-cols-2"
              aria-label="Social profiles"
            >
              {/* Subtle vertical divider */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-2 left-1/2 w-px -translate-x-1/2 bg-gradient-to-b from-transparent via-[var(--border-medium)] to-transparent"
              />
              {/* Subtle horizontal divider */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-2 top-1/2 h-px -translate-y-1/2 bg-gradient-to-r from-transparent via-[var(--border-medium)] to-transparent"
              />

              {platforms.map((item) => {
                const inner = (
                  <>
                    <SocialBrandIcon
                      platform={item.key}
                      variant="brand"
                      className="h-11 w-11 transition-transform duration-200 ease-out group-hover:scale-110"
                    />
                    <span className="mt-3.5 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent-gold)]">
                      <span>{item.label}</span>
                      <ArrowUpRight
                        aria-hidden="true"
                        className="h-3.5 w-3.5 text-[var(--accent-gold)] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      />
                    </span>
                  </>
                );

                if (item.url) {
                  return (
                    <a
                      key={item.key}
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Open ${item.label}`}
                      className="group flex flex-col items-center justify-center px-4 py-8 text-center transition-opacity duration-200 focus-visible:rounded-xl focus-visible:outline-2 focus-visible:outline-[var(--accent-gold)]"
                    >
                      {inner}
                    </a>
                  );
                }

                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() =>
                      setConfigNotice(
                        `${item.label} link is not yet configured. Add your verified ${item.label} URL in Admin CMS → Site Settings → Social Links.`,
                      )
                    }
                    title={`Configure ${item.label} URL in Admin Settings`}
                    aria-label={`${item.label} (configure URL in Admin Settings)`}
                    className="group flex flex-col items-center justify-center px-4 py-8 text-center transition-opacity duration-200 focus-visible:rounded-xl focus-visible:outline-2 focus-visible:outline-[var(--accent-gold)]"
                  >
                    {inner}
                  </button>
                );
              })}
            </div>

            {configNotice && (
              <p
                role="status"
                className="mt-3 text-center text-xs text-[var(--text-muted)]"
              >
                {configNotice}
              </p>
            )}
          </motion.div>

          {/* RIGHT COLUMN: Send Your Message Panel */}
          <motion.div
            variants={SECTION_REVEAL_VARIANTS}
            initial="hidden"
            whileInView="visible"
            viewport={SECTION_VIEWPORT}
            className="lg:col-span-7 lg:mt-28"
          >
            <ContactForm email={email} />
          </motion.div>
        </div>
      </div>
    </section>
  );
}

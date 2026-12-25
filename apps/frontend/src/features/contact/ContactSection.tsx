import { useState } from "react";
import { ArrowUpRight, Check, Copy, FileDown, MessageSquare } from "lucide-react";
import { motion } from "motion/react";
import type { SocialLinkDto } from "@portfolio/shared-types";
import {
  SECTION_REVEAL_VARIANTS,
  SECTION_VIEWPORT,
} from "@/components/animations/MotionPresets";
import { SectionHeader } from "@/components/common/SectionHeader";
import { SocialLogo3D, type SocialPlatform3D } from "@/components/common/SocialLogo3D";
import { ContactForm } from "@/components/forms/ContactForm";

interface ContactSectionProps {
  email: string;
  resumeUrl: string;
  socialLinks: SocialLinkDto[];
}

export function ContactSection({
  email,
  resumeUrl,
  socialLinks,
}: ContactSectionProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Clipboard blocked in restricted contexts
    }
  };

  const instagram = socialLinks.find((s) => s.id === "instagram");
  const linkedin = socialLinks.find((s) => s.id === "linkedin");
  const github = socialLinks.find((s) => s.id === "github");

  const channels: Array<{
    key: SocialPlatform3D;
    label: string;
    subtitle: string;
    href: string;
    external: boolean;
  }> = [
    {
      key: "instagram",
      label: instagram?.label ?? "Instagram",
      subtitle: instagram?.subtitle ?? "@_ganesh_0418",
      href: instagram?.url ?? "https://www.instagram.com/__ganesh_0418_/",
      external: true,
    },
    {
      key: "linkedin",
      label: linkedin?.label ?? "LinkedIn",
      subtitle: linkedin?.subtitle ?? "Professional Profile",
      href:
        linkedin?.url ??
        "https://www.linkedin.com/in/tirumala-ganesh-dasari-648512297/",
      external: true,
    },
    {
      key: "github",
      label: github?.label ?? "GitHub",
      subtitle: github?.subtitle ?? "Developer Profile",
      href: github?.url ?? "https://github.com/Gani-ctrl",
      external: true,
    },
    {
      key: "email",
      label: "Email",
      subtitle: email,
      href: `mailto:${email}`,
      external: false,
    },
  ];

  return (
    <section id="contact" className="relative scroll-mt-20 overflow-hidden py-16 pb-24 sm:py-20">
      {/* Subtle Restrained Ambient Spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-0 bottom-0 h-96 w-96 rounded-full opacity-40 blur-3xl"
        style={{
          background:
            "radial-gradient(circle, var(--glow-gold) 0%, transparent 72%)",
        }}
      />

      <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="CONNECT WITH ME"
          title="Let's Build Something Meaningful Together."
          description="Reach out via email, connect through my engineering and social profiles, or send a direct message."
          icon={<MessageSquare className="h-4 w-4" />}
        />

        <motion.div
          variants={SECTION_REVEAL_VARIANTS}
          initial="hidden"
          whileInView="visible"
          viewport={SECTION_VIEWPORT}
          className="grid grid-cols-1 gap-8 lg:grid-cols-12"
        >
          {/* Left Column: 4 Interactive 3D Social Channels & Direct Controls */}
          <div className="flex flex-col justify-between gap-5 lg:col-span-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1">
              {channels.map((item) => (
                <div
                  key={item.key}
                  className="surface-card group relative flex items-center justify-between gap-4 rounded-2xl p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--border-strong)] hover:shadow-[var(--shadow-elevated)]"
                >
                  <a
                    href={item.href}
                    {...(item.external
                      ? { target: "_blank", rel: "noopener noreferrer" }
                      : {})}
                    aria-label={`${item.label}: ${item.subtitle}`}
                    className="flex min-w-0 flex-1 items-center gap-4"
                  >
                    <SocialLogo3D platform={item.key} label={item.label} />

                    <div className="min-w-0 flex-1">
                      <span className="font-mono-code block text-[10px] font-medium tracking-[0.16em] text-[var(--accent-gold)] uppercase">
                        {item.label}
                      </span>
                      <p className="mt-0.5 truncate text-sm font-semibold text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent-gold)]">
                        {item.subtitle}
                      </p>
                    </div>
                  </a>

                  {item.key === "email" ? (
                    <button
                      type="button"
                      onClick={() => void handleCopyEmail()}
                      aria-label={copied ? "Email address copied" : "Copy email address"}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-2)] px-3 py-1.5 text-[11px] font-semibold text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--accent-gold)]"
                    >
                      {copied ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[var(--accent-emerald)]" />
                          <span className="text-[var(--accent-emerald)]">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  ) : (
                    <a
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Open ${item.label}`}
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--text-secondary)] transition-colors group-hover:text-[var(--accent-gold)]"
                    >
                      <ArrowUpRight className="h-4 w-4" />
                    </a>
                  )}
                </div>
              ))}
            </div>

            <a
              href={resumeUrl}
              target="_blank"
              rel="noopener noreferrer"
              download="Dasari_Tirumala_Ganesh_Resume.pdf"
              className="surface-card-gold flex items-center justify-between rounded-2xl px-5 py-4 text-sm font-semibold text-[var(--text-primary)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--accent-gold)]"
            >
              <span>Download Verified Resume (PDF)</span>
              <FileDown className="h-4 w-4 text-[var(--accent-gold)]" />
            </a>
          </div>

          {/* Right Column: Validated Dual-Notification Contact Form */}
          <div className="lg:col-span-7">
            <ContactForm email={email} />
          </div>
        </motion.div>
      </div>
    </section>
  );
}

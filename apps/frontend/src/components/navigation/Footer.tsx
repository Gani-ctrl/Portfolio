import { ArrowUp, Mail } from "lucide-react";
import type { SocialLinkDto } from "@portfolio/shared-types";
import { GdMonogram } from "@/components/common/GdMonogram";
import { PORTFOLIO_COPYRIGHT, PORTFOLIO_EMAIL } from "@/data/portfolioFallback";

interface FooterProps {
  socialLinks: SocialLinkDto[];
  email?: string;
}

export function Footer({ socialLinks, email = PORTFOLIO_EMAIL }: FooterProps) {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const configuredLinks = socialLinks.filter((link) => Boolean(link.url));

  return (
    <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-midnight)]/75 py-8">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <GdMonogram className="h-6 w-6" />
          <span className="text-sm font-semibold tracking-tight text-[var(--text-primary)]">
            Dasari Tirumala Ganesh
          </span>
        </div>

        <p className="text-center text-xs text-[var(--text-muted)]">
          {PORTFOLIO_COPYRIGHT}
        </p>

        <div className="flex items-center gap-4">
          <a
            href={`mailto:${email}`}
            aria-label={`Email ${email}`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--accent-gold)]"
          >
            <Mail className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Email</span>
          </a>

          {configuredLinks.map((social) => (
            <a
              key={social.id}
              href={social.url ?? "#"}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--accent-gold)]"
            >
              {social.label}
            </a>
          ))}

          <button
            type="button"
            onClick={scrollToTop}
            aria-label="Back to top"
            className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-1)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--accent-gold)]"
          >
            <span>Top</span>
            <ArrowUp className="h-3 w-3" />
          </button>
        </div>
      </div>
    </footer>
  );
}

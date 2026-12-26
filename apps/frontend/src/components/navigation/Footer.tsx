import type { SocialLinkDto } from "@portfolio/shared-types";
import { GdMonogram } from "@/components/common/GdMonogram";
import {
  SocialBrandIcon,
  type SocialBrandKey,
} from "@/components/common/SocialBrandIcons";
import { PORTFOLIO_COPYRIGHT } from "@/data/portfolioFallback";

interface FooterProps {
  socialLinks: SocialLinkDto[];
  email?: string;
  ownerName?: string;
}

export function Footer({ socialLinks }: FooterProps) {
  const findUrl = (id: SocialBrandKey, fallbackUrl: string | null = null) => {
    const match = socialLinks.find((s) => s.id === id && s.isPublished !== false);
    const trimmed = match?.url?.trim();
    return trimmed && trimmed.length > 0 ? trimmed : fallbackUrl;
  };

  const envXUrl =
    (import.meta.env.VITE_X_URL as string | undefined)?.trim() || null;
  const envDiscordUrl =
    (import.meta.env.VITE_DISCORD_URL as string | undefined)?.trim() || null;

  const footerIcons: Array<{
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
      key: "x",
      label: "X",
      url: findUrl("x", envXUrl),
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
      key: "discord",
      label: "Discord",
      url: findUrl("discord", envDiscordUrl),
    },
  ];

  return (
    <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-obsidian)]/95 py-6">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <GdMonogram className="h-6 w-6 shrink-0" />
          <p className="text-center text-xs text-[var(--text-secondary)] sm:text-left">
            {PORTFOLIO_COPYRIGHT}
          </p>
        </div>

        <div className="flex items-center gap-5" aria-label="Footer social links">
          {footerIcons.map((item) =>
            item.url ? (
              <a
                key={item.key}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={item.label}
                title={item.label}
                className="inline-flex items-center justify-center text-[var(--text-secondary)] transition-all duration-200 hover:scale-110 hover:text-[var(--accent-gold)]"
              >
                <SocialBrandIcon
                  platform={item.key}
                  variant="mono"
                  className="h-5 w-5"
                />
              </a>
            ) : (
              <span
                key={item.key}
                role="img"
                aria-label={`${item.label} (configure URL in Admin Settings)`}
                title={`Configure ${item.label} URL in Admin CMS → Site Settings`}
                className="inline-flex items-center justify-center text-[var(--text-secondary)]/70 transition-colors duration-200 hover:text-[var(--text-primary)]"
              >
                <SocialBrandIcon
                  platform={item.key}
                  variant="mono"
                  className="h-5 w-5"
                />
              </span>
            ),
          )}
        </div>
      </div>
    </footer>
  );
}

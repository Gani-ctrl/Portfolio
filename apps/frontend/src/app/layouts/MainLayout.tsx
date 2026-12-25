import type { ReactNode } from "react";
import type { NavItem, SocialLinkDto } from "@portfolio/shared-types";
import { Footer } from "@/components/navigation/Footer";
import { Navbar } from "@/components/navigation/Navbar";

interface MainLayoutProps {
  navItems: NavItem[];
  activeSection: string;
  socialLinks: SocialLinkDto[];
  email: string;
  children: ReactNode;
}

export function MainLayout({
  navItems,
  activeSection,
  socialLinks,
  email,
  children,
}: MainLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-obsidian)] text-[var(--text-primary)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:rounded-lg focus:bg-[var(--accent-gold)] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[var(--text-on-accent)]"
      >
        Skip to main content
      </a>

      <Navbar items={navItems} activeSection={activeSection} />

      <main id="main-content" className="flex-1">
        {children}
      </main>

      <Footer socialLinks={socialLinks} email={email} />
    </div>
  );
}

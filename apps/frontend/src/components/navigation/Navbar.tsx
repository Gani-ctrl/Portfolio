import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type { NavItem } from "@portfolio/shared-types";
import { GdMonogram } from "@/components/common/GdMonogram";
import { useSecretLogoGesture } from "@/hooks/useSecretLogoGesture";
import { ThemeToggle } from "./ThemeToggle";

interface NavbarProps {
  items: NavItem[];
  activeSection: string;
  onSecretAdminTrigger?: () => void;
}

export function Navbar({
  items,
  activeSection,
  onSecretAdminTrigger,
}: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const singleTapScrollTimerRef = useRef<number | null>(null);

  const { registerTap } = useSecretLogoGesture({
    requiredTaps: 5,
    resetDelayMs: 1800,
    onUnlock: () => {
      if (singleTapScrollTimerRef.current !== null) {
        window.clearTimeout(singleTapScrollTimerRef.current);
        singleTapScrollTimerRef.current = null;
      }
      onSecretAdminTrigger?.();
    },
  });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (singleTapScrollTimerRef.current !== null) {
        window.clearTimeout(singleTapScrollTimerRef.current);
      }
    };
  }, []);

  const scrollToHref = (href: string) => {
    setMobileOpen(false);
    const id = href.replace(/^#/, "");
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-300 ${
        scrolled
          ? "glass-nav shadow-[var(--shadow-card)]"
          : "border-b border-transparent bg-[var(--bg-obsidian)]/75 backdrop-blur-md"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Left Identity (secret 5-tap unlock on GD monogram without visible admin hints) */}
        <div className="flex items-center gap-2.5 text-left">
          <button
            type="button"
            data-secret-logo="true"
            aria-label="Dasari Tirumala Ganesh Home"
            onClick={() => {
              if (singleTapScrollTimerRef.current !== null) {
                window.clearTimeout(singleTapScrollTimerRef.current);
                singleTapScrollTimerRef.current = null;
              }
              const count = registerTap("click");
              if (count === 1) {
                singleTapScrollTimerRef.current = window.setTimeout(() => {
                  scrollToHref("#home");
                  singleTapScrollTimerRef.current = null;
                }, 260);
              }
            }}
            className="inline-flex cursor-pointer items-center justify-center rounded-md focus-visible:outline-2"
          >
            <GdMonogram className="h-7 w-7 shrink-0" />
          </button>
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              scrollToHref("#home");
            }}
            className="hidden text-sm font-semibold tracking-tight text-[var(--text-primary)] sm:inline-block"
          >
            Dasari Tirumala Ganesh
          </a>
        </div>

        {/* Centered Navigation Links (No unnecessary heavy pill boxes) */}
        <nav aria-label="Primary Navigation" className="hidden lg:flex lg:items-center lg:gap-7">
          {items.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <a
                key={item.id}
                href={item.href}
                onClick={(e) => {
                  e.preventDefault();
                  scrollToHref(item.href);
                }}
                className={`relative py-2 text-sm font-medium transition-colors duration-200 ${
                  isActive
                    ? "text-[var(--text-primary)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {item.label}
                {isActive && (
                  <motion.span
                    layoutId="navbar-active-underline"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-[var(--accent-gold)]"
                  />
                )}
              </a>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-3">
          <ThemeToggle />

          <a
            href="#contact"
            onClick={(e) => {
              e.preventDefault();
              scrollToHref("#contact");
            }}
            className="hidden items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--surface-1)] px-4 py-2 text-xs font-semibold tracking-wide text-[var(--text-primary)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[var(--accent-gold)] hover:text-[var(--text-on-accent)] sm:inline-flex"
          >
            <span>Get in Touch</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileOpen}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-1)] text-[var(--text-primary)] lg:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            aria-label="Mobile Navigation"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden border-t border-[var(--border-subtle)] bg-[var(--bg-midnight)] lg:hidden"
          >
            <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-3 sm:px-6">
              {items.map((item) => {
                const isActive = activeSection === item.id;
                return (
                  <a
                    key={item.id}
                    href={item.href}
                    onClick={(e) => {
                      e.preventDefault();
                      scrollToHref(item.href);
                    }}
                    className={`rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-[var(--surface-2)] text-[var(--accent-gold)]"
                        : "text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {item.label}
                  </a>
                );
              })}
              <a
                href="#contact"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToHref("#contact");
                }}
                className="mt-2 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--accent-gold)] px-4 py-2.5 text-sm font-semibold text-[var(--text-on-accent)]"
              >
                <span>Get in Touch</span>
                <ArrowUpRight className="h-4 w-4" />
              </a>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}

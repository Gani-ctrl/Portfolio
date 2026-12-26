import { useCallback, useEffect, useState } from "react";
import { loadPortfolioSnapshot, type PortfolioSnapshot } from "@/services/api";
import {
  FALLBACK_CERTIFICATES,
  FALLBACK_HERO_CONTENT,
  FALLBACK_PROJECTS,
  FALLBACK_ROLES,
  FALLBACK_ROLE_RESOURCES,
  FALLBACK_SOCIAL_LINKS,
  FALLBACK_TECH_CATEGORIES,
  PORTFOLIO_EMAIL,
} from "@/data/portfolioFallback";

const INITIAL_STATE: PortfolioSnapshot = {
  settings: {
    siteTitle: "Dasari Tirumala Ganesh — Portfolio",
    ownerName: "Dasari Tirumala Ganesh",
    email: PORTFOLIO_EMAIL,
    resumeUrl: "/assets/Dasari_Tirumala_Ganesh_Resume.pdf",
    portraitUrl: "/images/ganesh-portrait.webp",
    defaultTheme: "dark",
    publicSections: {
      roles: true,
      techStack: true,
      projects: true,
      certificates: true,
      contact: true,
      resume: true,
    },
  },
  profile: {
    fullName: FALLBACK_HERO_CONTENT.fullName,
    headlineTitles: FALLBACK_HERO_CONTENT.titles,
    shortIntro: FALLBACK_HERO_CONTENT.titles.join(" | "),
    heroDescription: FALLBACK_HERO_CONTENT.summary,
    portraitUrl: "/images/ganesh-portrait.webp",
    degree: "B.Tech in Computer Science & Engineering",
    college: "Lakireddy Bali Reddy College of Engineering",
    universityStatus: "Autonomous, JNTUK",
    cgpa: "7.6",
    locationLabel: "Andhra Pradesh, India",
    interests: [
      "Product Design",
      "Full Stack Development",
      "UI/UX Design",
      "Artificial Intelligence",
      "Problem Solving",
      "Technology & Innovation",
    ],
  },
  socialLinks: FALLBACK_SOCIAL_LINKS,
  projects: FALLBACK_PROJECTS,
  certificates: FALLBACK_CERTIFICATES,
  techCategories: FALLBACK_TECH_CATEGORIES,
  roles: FALLBACK_ROLES,
  roleResources: FALLBACK_ROLE_RESOURCES,
  source: "fallback",
};

export function usePortfolioData() {
  const [snapshot, setSnapshot] = useState<PortfolioSnapshot>(INITIAL_STATE);

  const refresh = useCallback(async (signal?: AbortSignal) => {
    const loaded = await loadPortfolioSnapshot(signal);
    setSnapshot(loaded);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void refresh(controller.signal);
    return () => controller.abort();
  }, [refresh]);

  return {
    ...snapshot,
    refresh,
  };
}

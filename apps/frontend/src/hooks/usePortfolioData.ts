import { useEffect, useState } from "react";
import { loadPortfolioSnapshot, type PortfolioSnapshot } from "@/services/api";
import {
  FALLBACK_CERTIFICATES,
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
    portraitUrl: null,
    defaultTheme: "dark",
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

  useEffect(() => {
    const controller = new AbortController();
    void loadPortfolioSnapshot(controller.signal).then((loaded) => {
      setSnapshot(loaded);
    });
    return () => controller.abort();
  }, []);

  return snapshot;
}

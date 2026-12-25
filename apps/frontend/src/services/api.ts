import type {
  ApiErrorResponse,
  CertificateDto,
  ContactSubmissionRequest,
  ContactSubmissionResponse,
  ProjectDto,
  RoleDto,
  RoleResourceDto,
  SiteSettingsDto,
  SocialLinkDto,
  TechCategoryDto,
} from "@portfolio/shared-types";
import { validateContactSubmission } from "@portfolio/validation";
import {
  FALLBACK_CERTIFICATES,
  FALLBACK_PROJECTS,
  FALLBACK_ROLES,
  FALLBACK_ROLE_RESOURCES,
  FALLBACK_SOCIAL_LINKS,
  FALLBACK_TECH_CATEGORIES,
  PORTFOLIO_EMAIL,
} from "@/data/portfolioFallback";

const apiEnabled = import.meta.env.VITE_ENABLE_API === "true";
const apiBaseUrl = (
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? "http://127.0.0.1:4000"
).replace(/\/+$/, "");

export interface PortfolioSnapshot {
  settings: SiteSettingsDto;
  socialLinks: SocialLinkDto[];
  projects: ProjectDto[];
  certificates: CertificateDto[];
  techCategories: TechCategoryDto[];
  roles: RoleDto[];
  roleResources: RoleResourceDto[];
  source: "api" | "fallback";
}

const DEFAULT_SNAPSHOT: PortfolioSnapshot = {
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

async function fetchJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(`${apiBaseUrl}${path}`, { signal });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} on ${path}`);
  }
  return (await res.json()) as T;
}

export async function loadPortfolioSnapshot(
  signal?: AbortSignal,
): Promise<PortfolioSnapshot> {
  if (!apiEnabled) {
    return DEFAULT_SNAPSHOT;
  }

  try {
    const [settingsRes, techRes, projectsRes, certsRes, rolesRes] =
      await Promise.all([
        fetchJson<{ settings: SiteSettingsDto; socialLinks: SocialLinkDto[] }>(
          "/api/v1/settings",
          signal,
        ),
        fetchJson<{ categories: TechCategoryDto[] }>(
          "/api/v1/technologies",
          signal,
        ),
        fetchJson<{ projects: ProjectDto[] }>("/api/v1/projects", signal),
        fetchJson<{ certificates: CertificateDto[] }>(
          "/api/v1/certificates",
          signal,
        ),
        fetchJson<{ roles: RoleDto[]; resources: RoleResourceDto[] }>(
          "/api/v1/roles",
          signal,
        ),
      ]);

    return {
      settings: settingsRes.settings,
      socialLinks: settingsRes.socialLinks,
      techCategories: techRes.categories,
      projects: projectsRes.projects,
      certificates: certsRes.certificates,
      roles: rolesRes.roles,
      roleResources: rolesRes.resources,
      source: "api",
    };
  } catch {
    return DEFAULT_SNAPSHOT;
  }
}

export async function submitPortfolioContact(
  payload: ContactSubmissionRequest,
): Promise<ContactSubmissionResponse> {
  const checked = validateContactSubmission(payload);
  if (!checked.success || !checked.data) {
    throw {
      ok: false,
      error: checked.error ?? "Please verify the form fields.",
      fieldErrors: checked.fieldErrors,
    } satisfies ApiErrorResponse;
  }

  // Contact form requires backend server to execute Resend + private Meta WhatsApp Cloud API cleanly
  if (!apiEnabled) {
    throw {
      ok: false,
      error: `Backend notification service is disabled in static preview (set VITE_ENABLE_API=true and start the backend server). You can reach me immediately at ${PORTFOLIO_EMAIL}.`,
    } satisfies ApiErrorResponse;
  }

  const response = await fetch(`${apiBaseUrl}/api/contact`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(checked.data.idempotencyKey
        ? { "Idempotency-Key": checked.data.idempotencyKey }
        : {}),
    },
    body: JSON.stringify(checked.data),
  });

  const data = (await response.json()) as
    | ContactSubmissionResponse
    | ApiErrorResponse;

  if (!response.ok || !data.ok) {
    throw data;
  }

  return data;
}

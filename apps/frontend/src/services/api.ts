import type {
  ApiErrorResponse,
  BackendHealthResponse,
  CertificateDto,
  ContactSubmissionRequest,
  ContactSubmissionResponse,
  ProfileSettingsDto,
  ProjectDto,
  RoleDto,
  RoleResourceDto,
  SiteSettingsDto,
  SocialLinkDto,
  TechCategoryDto,
} from "@portfolio/shared-types";
import { validateContactSubmission } from "@portfolio/validation";
import { validateContactAttachmentMetadata } from "@/utils/contactAttachments";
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

const rawApiBase = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? "";
const apiBaseUrl = rawApiBase.trim().replace(/\/+$/, "");

function buildApiUrl(path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return apiBaseUrl ? `${apiBaseUrl}${normalizedPath}` : normalizedPath;
}

export interface PortfolioSnapshot {
  settings: SiteSettingsDto;
  profile: ProfileSettingsDto;
  socialLinks: SocialLinkDto[];
  projects: ProjectDto[];
  certificates: CertificateDto[];
  techCategories: TechCategoryDto[];
  roles: RoleDto[];
  roleResources: RoleResourceDto[];
  source: "api" | "fallback";
}

const DEFAULT_PROFILE: ProfileSettingsDto = {
  fullName: FALLBACK_HERO_CONTENT.fullName,
  headlineTitles: FALLBACK_HERO_CONTENT.titles,
  shortIntro: FALLBACK_HERO_CONTENT.titles.join(" | "),
  heroDescription: FALLBACK_HERO_CONTENT.summary,
  portraitUrl: FALLBACK_HERO_CONTENT.portraitUrl,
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
};

const DEFAULT_SNAPSHOT: PortfolioSnapshot = {
  settings: {
    siteTitle: "Dasari Tirumala Ganesh — Portfolio",
    ownerName: "Dasari Tirumala Ganesh",
    email: PORTFOLIO_EMAIL,
    resumeUrl: "/assets/Dasari_Tirumala_Ganesh_Resume.pdf",
    portraitUrl: null,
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
  profile: DEFAULT_PROFILE,
  socialLinks: FALLBACK_SOCIAL_LINKS,
  projects: FALLBACK_PROJECTS,
  certificates: FALLBACK_CERTIFICATES,
  techCategories: FALLBACK_TECH_CATEGORIES,
  roles: FALLBACK_ROLES,
  roleResources: FALLBACK_ROLE_RESOURCES,
  source: "fallback",
};

async function fetchJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(buildApiUrl(path), { signal });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} on ${path}`);
  }
  return (await res.json()) as T;
}

export async function checkBackendHealth(
  signal?: AbortSignal,
): Promise<BackendHealthResponse | null> {
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 3500);
    if (signal) {
      signal.addEventListener("abort", () => controller.abort(), { once: true });
    }
    try {
      const data = await fetchJson<BackendHealthResponse>(
        "/api/v1/health",
        controller.signal,
      );
      return data.ok ? data : null;
    } finally {
      window.clearTimeout(timer);
    }
  } catch {
    return null;
  }
}

export async function loadPortfolioSnapshot(
  signal?: AbortSignal,
): Promise<PortfolioSnapshot> {
  try {
    const [settingsRes, techRes, projectsRes, certsRes, rolesRes] =
      await Promise.all([
        fetchJson<{
          settings: SiteSettingsDto;
          socialLinks: SocialLinkDto[];
          profile?: ProfileSettingsDto;
        }>("/api/v1/settings", signal),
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
      profile: settingsRes.profile ?? DEFAULT_PROFILE,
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
  attachments: File[] = [],
): Promise<ContactSubmissionResponse> {
  const checked = validateContactSubmission(payload);
  if (!checked.success || !checked.data) {
    throw {
      ok: false,
      error: checked.error ?? "Please verify the form fields.",
      fieldErrors: checked.fieldErrors,
    } satisfies ApiErrorResponse;
  }

  if (attachments.length > 0) {
    const fileCheck = validateContactAttachmentMetadata(attachments);
    if (!fileCheck.ok) {
      throw {
        ok: false,
        error: fileCheck.error,
        fieldErrors: { attachments: fileCheck.error },
      } satisfies ApiErrorResponse;
    }
  }

  let body: BodyInit;
  const headers: Record<string, string> = {};
  if (checked.data.idempotencyKey) {
    headers["Idempotency-Key"] = checked.data.idempotencyKey;
  }

  if (attachments.length > 0) {
    const form = new FormData();
    form.append("name", checked.data.name);
    form.append("email", checked.data.email);
    form.append("subject", checked.data.subject);
    form.append("message", checked.data.message);
    if (checked.data.idempotencyKey) {
      form.append("idempotencyKey", checked.data.idempotencyKey);
    }
    form.append("website", checked.data.website ?? "");
    for (const file of attachments) {
      form.append("attachments", file);
    }
    body = form;
  } else {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(checked.data);
  }

  let response: Response;
  try {
    response = await fetch(buildApiUrl("/api/contact"), {
      method: "POST",
      headers,
      body,
    });
  } catch {
    throw {
      ok: false,
      error: `Could not reach the backend email server. Start the backend service and click Safe Retry, or email ${PORTFOLIO_EMAIL} directly.`,
    } satisfies ApiErrorResponse;
  }

  let parsedBody: ContactSubmissionResponse | ApiErrorResponse | null = null;
  try {
    parsedBody = (await response.json()) as
      | ContactSubmissionResponse
      | ApiErrorResponse;
  } catch {
    throw {
      ok: false,
      error: `Backend server returned an unreadable response (HTTP ${response.status}).`,
    } satisfies ApiErrorResponse;
  }

  if (!response.ok || !parsedBody.ok) {
    throw parsedBody;
  }

  return parsedBody;
}

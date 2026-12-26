import type {
  AdminActivityLogDto,
  AdminMessageDto,
  AdminMessageStatus,
  AdminOverviewDto,
  AdminResumeDto,
  AdminSessionResponse,
  AdminStorageUploadResult,
  CertificateDto,
  ProfileSettingsDto,
  ProjectDto,
  RoleDto,
  SiteSettingsDto,
  SocialLinkDto,
  StorageBucketId,
  TechCategoryDto,
  TechItemDto,
} from "@portfolio/shared-types";

const rawApiBase = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? "";
const apiBaseUrl = rawApiBase.trim().replace(/\/+$/, "");

function apiUrl(path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return apiBaseUrl ? `${apiBaseUrl}${normalized}` : normalized;
}

let memoryCsrfToken: string | null = null;

export function setAdminCsrfToken(token: string | null): void {
  memoryCsrfToken = token;
}

function readCookieCsrf(): string | null {
  if (typeof document === "undefined") return null;
  const parts = document.cookie.split(";");
  for (const part of parts) {
    const idx = part.indexOf("=");
    if (idx <= 0) continue;
    const k = part.slice(0, idx).trim();
    if (k === "gd_admin_csrf") {
      try {
        return decodeURIComponent(part.slice(idx + 1).trim());
      } catch {
        return part.slice(idx + 1).trim();
      }
    }
  }
  return null;
}

function getCsrfToken(): string | null {
  return memoryCsrfToken ?? readCookieCsrf();
}

async function adminFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const method = (init.method ?? "GET").toUpperCase();
  const headers = new Headers(init.headers);

  if (!headers.has("Content-Type") && !(init.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
    const csrf = getCsrfToken();
    if (csrf) {
      headers.set("X-CSRF-Token", csrf);
    }
  }

  const response = await fetch(apiUrl(path), {
    ...init,
    headers,
    credentials: "include",
  });

  const data = (await response.json().catch(() => null)) as
    | (T & { error?: string })
    | { ok?: false; error?: string }
    | null;

  if (!response.ok) {
    const errMsg =
      (data && typeof data === "object" && "error" in data && data.error) ||
      `Request failed (${response.status}).`;
    throw new Error(errMsg);
  }

  return data as T;
}

// ============================================================================
// Authentication
// ============================================================================

export async function checkAdminSession(): Promise<AdminSessionResponse> {
  const res = await adminFetch<AdminSessionResponse>("/api/v1/admin/auth/session");
  if (res.csrfToken) {
    setAdminCsrfToken(res.csrfToken);
  } else if (!res.authenticated) {
    setAdminCsrfToken(null);
  }
  return res;
}

export async function loginAdminAccount(input: {
  username: string;
  password: string;
  rememberMe: boolean;
}): Promise<AdminSessionResponse> {
  const res = await adminFetch<AdminSessionResponse>("/api/v1/admin/auth/login", {
    method: "POST",
    body: JSON.stringify(input),
  });
  setAdminCsrfToken(res.csrfToken ?? null);
  return res;
}

export async function logoutAdminAccount(): Promise<void> {
  try {
    await adminFetch("/api/v1/admin/auth/logout", { method: "POST" });
  } finally {
    setAdminCsrfToken(null);
  }
}

// ============================================================================
// Dashboard & Audit Logs
// ============================================================================

export function fetchAdminOverview(): Promise<AdminOverviewDto> {
  return adminFetch<AdminOverviewDto>("/api/v1/admin/overview");
}

export function fetchAdminActivity(): Promise<{ logs: AdminActivityLogDto[] }> {
  return adminFetch<{ logs: AdminActivityLogDto[] }>("/api/v1/admin/activity");
}

// ============================================================================
// Storage Upload & Signed Private Downloads
// ============================================================================

export async function uploadAdminFile(
  bucket: StorageBucketId,
  file: File,
  visibility: "public" | "private" = "public",
): Promise<AdminStorageUploadResult> {
  const form = new FormData();
  form.append("bucket", bucket);
  form.append("visibility", visibility);
  form.append("file", file);

  return adminFetch<AdminStorageUploadResult>("/api/v1/admin/storage/upload", {
    method: "POST",
    body: form,
  });
}

export async function fetchAdminStorageSignedUrl(
  bucket: StorageBucketId,
  objectPath: string,
): Promise<string> {
  const res = await adminFetch<{ ok: true; signedUrl: string }>(
    `/api/v1/storage/signed-url?bucket=${encodeURIComponent(bucket)}&path=${encodeURIComponent(objectPath)}`,
  );
  return res.signedUrl.startsWith("/") ? apiUrl(res.signedUrl) : res.signedUrl;
}

// ============================================================================
// Roles Management
// ============================================================================

export function fetchAdminRoles(): Promise<{ roles: RoleDto[]; source: string }> {
  return adminFetch<{ roles: RoleDto[]; source: string }>("/api/v1/admin/roles");
}

export async function saveAdminRole(
  rolePayload: Record<string, unknown>,
  existingSlug?: string,
): Promise<RoleDto> {
  const path = existingSlug
    ? `/api/v1/admin/roles/${encodeURIComponent(existingSlug)}`
    : "/api/v1/admin/roles";
  const res = await adminFetch<{ ok: true; role: RoleDto }>(path, {
    method: existingSlug ? "PUT" : "POST",
    body: JSON.stringify(rolePayload),
  });
  return res.role;
}

export async function removeAdminRole(slug: string): Promise<void> {
  await adminFetch(`/api/v1/admin/roles/${encodeURIComponent(slug)}`, {
    method: "DELETE",
  });
}

// ============================================================================
// Projects Management
// ============================================================================

export function fetchAdminProjects(): Promise<{ projects: ProjectDto[]; source: string }> {
  return adminFetch<{ projects: ProjectDto[]; source: string }>(
    "/api/v1/admin/projects",
  );
}

export async function saveAdminProject(
  payload: Record<string, unknown>,
  existingSlug?: string,
): Promise<ProjectDto> {
  const path = existingSlug
    ? `/api/v1/admin/projects/${encodeURIComponent(existingSlug)}`
    : "/api/v1/admin/projects";
  const res = await adminFetch<{ ok: true; project: ProjectDto }>(path, {
    method: existingSlug ? "PUT" : "POST",
    body: JSON.stringify(payload),
  });
  return res.project;
}

export async function removeAdminProject(slug: string): Promise<void> {
  await adminFetch(`/api/v1/admin/projects/${encodeURIComponent(slug)}`, {
    method: "DELETE",
  });
}

// ============================================================================
// Certificates Management
// ============================================================================

export function fetchAdminCertificates(): Promise<{
  certificates: CertificateDto[];
  source: string;
}> {
  return adminFetch<{ certificates: CertificateDto[]; source: string }>(
    "/api/v1/admin/certificates",
  );
}

export async function saveAdminCertificate(
  payload: Record<string, unknown>,
  existingSlug?: string,
): Promise<CertificateDto> {
  const path = existingSlug
    ? `/api/v1/admin/certificates/${encodeURIComponent(existingSlug)}`
    : "/api/v1/admin/certificates";
  const res = await adminFetch<{ ok: true; certificate: CertificateDto }>(path, {
    method: existingSlug ? "PUT" : "POST",
    body: JSON.stringify(payload),
  });
  return res.certificate;
}

export async function removeAdminCertificate(slug: string): Promise<void> {
  await adminFetch(`/api/v1/admin/certificates/${encodeURIComponent(slug)}`, {
    method: "DELETE",
  });
}

export async function fetchAdminCertificatePdfUrl(slug: string): Promise<string> {
  const res = await adminFetch<{ ok: true; url: string }>(
    `/api/v1/admin/certificates/${encodeURIComponent(slug)}/pdf`,
  );
  return res.url.startsWith("/") ? apiUrl(res.url) : res.url;
}

// ============================================================================
// Tech Stack Management
// ============================================================================

export function fetchAdminTechnologies(): Promise<{
  categories: TechCategoryDto[];
  source: string;
}> {
  return adminFetch<{ categories: TechCategoryDto[]; source: string }>(
    "/api/v1/admin/technologies",
  );
}

export async function saveAdminTechnology(
  payload: Record<string, unknown>,
  existingSlug?: string,
): Promise<TechItemDto> {
  const path = existingSlug
    ? `/api/v1/admin/technologies/${encodeURIComponent(existingSlug)}`
    : "/api/v1/admin/technologies";
  const res = await adminFetch<{ ok: true; technology: TechItemDto }>(path, {
    method: existingSlug ? "PUT" : "POST",
    body: JSON.stringify(payload),
  });
  return res.technology;
}

export async function removeAdminTechnology(slug: string): Promise<void> {
  await adminFetch(`/api/v1/admin/technologies/${encodeURIComponent(slug)}`, {
    method: "DELETE",
  });
}

// ============================================================================
// Profile, Resume, Messages & Settings
// ============================================================================

export function fetchAdminProfile(): Promise<{ profile: ProfileSettingsDto }> {
  return adminFetch<{ profile: ProfileSettingsDto }>("/api/v1/admin/profile");
}

export async function saveAdminProfile(
  payload: Record<string, unknown>,
): Promise<ProfileSettingsDto> {
  const res = await adminFetch<{ ok: true; profile: ProfileSettingsDto }>(
    "/api/v1/admin/profile",
    {
      method: "PUT",
      body: JSON.stringify(payload),
    },
  );
  return res.profile;
}

export function fetchAdminResume(): Promise<AdminResumeDto> {
  return adminFetch<AdminResumeDto>("/api/v1/admin/resume");
}

export async function saveAdminResume(payload: {
  resumeUrl: string;
  fileName: string;
}): Promise<AdminResumeDto> {
  const res = await adminFetch<{ ok: true; resume: AdminResumeDto }>(
    "/api/v1/admin/resume",
    {
      method: "PUT",
      body: JSON.stringify(payload),
    },
  );
  return res.resume;
}

export function fetchAdminMessages(params: {
  q?: string;
  status?: string;
  sort?: "newest" | "oldest";
}): Promise<{
  messages: AdminMessageDto[];
  counts: { all: number; unread: number; read: number; archived: number };
}> {
  const search = new URLSearchParams();
  if (params.q) search.set("q", params.q);
  if (params.status) search.set("status", params.status);
  if (params.sort) search.set("sort", params.sort);
  const qs = search.toString();
  return adminFetch(`/api/v1/admin/messages${qs ? `?${qs}` : ""}`);
}

export async function updateAdminMessageStatus(
  id: string,
  status: AdminMessageStatus,
): Promise<AdminMessageDto> {
  const res = await adminFetch<{ ok: true; message: AdminMessageDto }>(
    `/api/v1/admin/messages/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify({ status }),
    },
  );
  return res.message;
}

export async function removeAdminMessage(id: string): Promise<void> {
  await adminFetch(`/api/v1/admin/messages/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export function fetchAdminSettings(): Promise<{
  settings: SiteSettingsDto;
  socialLinks: SocialLinkDto[];
}> {
  return adminFetch<{ settings: SiteSettingsDto; socialLinks: SocialLinkDto[] }>(
    "/api/v1/admin/settings",
  );
}

export async function saveAdminSettings(
  payload: Record<string, unknown>,
): Promise<{ settings: SiteSettingsDto; socialLinks: SocialLinkDto[] }> {
  return adminFetch<{ settings: SiteSettingsDto; socialLinks: SocialLinkDto[] }>(
    "/api/v1/admin/settings",
    {
      method: "PUT",
      body: JSON.stringify(payload),
    },
  );
}

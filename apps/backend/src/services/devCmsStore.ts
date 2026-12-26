import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type {
  AdminActivityLogDto,
  AdminMessageDto,
  AdminUserDto,
  CertificateDto,
  ContactAttachmentDto,
  NotificationChannelStatus,
  ProfileSettingsDto,
  ProjectDto,
  RoleDto,
  RoleExternalLink,
  RoleResourceDto,
  SiteSettingsDto,
  SocialLinkDto,
  SubmissionLifecycleStatus,
  TechCategoryDto,
} from "@portfolio/shared-types";
import type { BackendEnv } from "../config/env.js";
import {
  FALLBACK_CERTIFICATES,
  FALLBACK_HERO,
  FALLBACK_PROJECTS,
  FALLBACK_ROLES,
  FALLBACK_ROLE_RESOURCES,
  FALLBACK_SITE_SETTINGS,
  FALLBACK_SOCIAL_LINKS,
  FALLBACK_TECH_CATEGORIES,
} from "../data/fallbackCatalog.js";

export interface DevSessionRecord {
  id: string;
  adminUserId: string;
  username: string;
  displayName: string;
  role: "super_admin" | "admin";
  tokenHash: string;
  csrfToken: string;
  csrfTokenHash: string;
  rememberMe: boolean;
  expiresAt: string;
  revokedAt: string | null;
  createdAt: string;
}

export interface DevCmsState {
  roles: RoleDto[];
  projects: ProjectDto[];
  certificates: CertificateDto[];
  techCategories: TechCategoryDto[];
  roleExternalLinks: Record<string, RoleExternalLink[]>;
  profile: ProfileSettingsDto;
  settings: SiteSettingsDto;
  socialLinks: SocialLinkDto[];
  messages: AdminMessageDto[];
  sessions: DevSessionRecord[];
  activityLogs: AdminActivityLogDto[];
  adminUserLastLoginAt: string | null;
  catalogMutated?: boolean;
  adminUsers: Array<
    AdminUserDto & {
      passwordHash: string;
      isActive: boolean;
    }
  >;
}

const memoryStores = new Map<string, DevCmsState>();

function buildInitialState(): DevCmsState {
  const projects: ProjectDto[] = structuredClone(FALLBACK_PROJECTS).map(
    (proj, index) => {
      const linkedRoles = FALLBACK_ROLE_RESOURCES.filter(
        (r) => r.type === "project" && r.projectId === proj.id,
      ).flatMap((r) => r.roleIds);

      return {
        ...proj,
        isPublished: true,
        displayOrder: index + 1,
        skills: proj.skills ?? [],
        caseStudyUrl: proj.caseStudyUrl ?? null,
        relatedRoleIds: Array.from(new Set(linkedRoles)),
      };
    },
  );

  const certificates: CertificateDto[] = structuredClone(FALLBACK_CERTIFICATES).map(
    (cert, index) => {
      const linkedRoles = FALLBACK_ROLE_RESOURCES.filter(
        (r) => r.type === "certificate" && r.certificateId === cert.id,
      ).flatMap((r) => r.roleIds);

      return {
        ...cert,
        isPublished: true,
        displayOrder: index + 1,
        pdfPath: null,
        hasPrivatePdf: false,
        relatedRoleIds: Array.from(new Set(linkedRoles)),
      };
    },
  );

  const techCategories: TechCategoryDto[] = structuredClone(
    FALLBACK_TECH_CATEGORIES,
  ).map((cat) => ({
    ...cat,
    items: cat.items.map((item, idx) => {
      const relatedRoles = FALLBACK_ROLES.filter((role) =>
        role.toolCategories.some((tc) =>
          tc.items.some(
            (ti) =>
              ti.iconKey === item.iconKey ||
              ti.name.toLowerCase() === item.name.toLowerCase(),
          ),
        ),
      ).map((r) => r.id);

      return {
        ...item,
        categoryId: cat.id,
        displayOrder: idx + 1,
        isPublished: true,
        logoUrl: null,
        relatedRoleIds: relatedRoles,
      };
    }),
  }));

  const roles: RoleDto[] = structuredClone(FALLBACK_ROLES).map((role, idx) => {
    const assignedProjectIds = projects
      .filter((p) => p.relatedRoleIds?.includes(role.id))
      .map((p) => p.id);
    const assignedCertificateIds = certificates
      .filter((c) => c.relatedRoleIds?.includes(role.id))
      .map((c) => c.id);
    const assignedTechnologyIds = techCategories
      .flatMap((c) => c.items)
      .filter((t) => t.relatedRoleIds?.includes(role.id))
      .map((t) => t.id);

    return {
      ...role,
      tagline:
        role.tagline ??
        `${role.title} focus with verified projects, tools, and credentials.`,
      isPublished: true,
      displayOrder: idx + 1,
      externalLinks: [],
      assignedProjectIds,
      assignedCertificateIds,
      assignedTechnologyIds,
    };
  });

  const socialLinks: SocialLinkDto[] = structuredClone(FALLBACK_SOCIAL_LINKS).map(
    (s) => ({
      ...s,
      isPublished: true,
    }),
  );

  return {
    roles,
    projects,
    certificates,
    techCategories,
    roleExternalLinks: {},
    profile: {
      fullName: FALLBACK_HERO.fullName,
      headlineTitles: [...FALLBACK_HERO.titles],
      shortIntro: FALLBACK_HERO.titles.join(" | "),
      heroDescription: FALLBACK_HERO.summary,
      portraitUrl: FALLBACK_SITE_SETTINGS.portraitUrl,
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
      updatedAt: null,
    },
    settings: {
      ...structuredClone(FALLBACK_SITE_SETTINGS),
      tagline: FALLBACK_HERO.titles.join(" | "),
      resumeFileName: "Dasari_Tirumala_Ganesh_Resume.pdf",
      resumeUploadedAt: null,
      seoTitle:
        "Dasari Tirumala Ganesh — Developer | Designer | Technology Enthusiast",
      seoDescription:
        "Portfolio of Dasari Tirumala Ganesh — Computer Science graduate specializing in UI/UX Design, Full-Stack Development, Software Engineering, and Applied AI.",
      ogImageUrl: null,
      publicSections: {
        roles: true,
        techStack: true,
        projects: true,
        certificates: true,
        contact: true,
        resume: true,
      },
    },
    socialLinks,
    messages: [],
    sessions: [],
    activityLogs: [],
    adminUserLastLoginAt: null,
    adminUsers: [],
  };
}

function resolveStoreKey(env: BackendEnv): string {
  return env.devDataFile ?? (env.nodeEnv === "test" ? `test-${process.pid}` : "dev-default");
}

function resolvePersistencePath(env: BackendEnv): string | null {
  if (env.devDataFile) {
    return env.devDataFile;
  }
  if (env.nodeEnv === "test") {
    return null;
  }
  return path.resolve(process.cwd(), ".data/dev-cms-store.json");
}

export function getDevCmsStore(env: BackendEnv): DevCmsState {
  const key = resolveStoreKey(env);
  let existing = memoryStores.get(key);
  if (existing) {
    return existing;
  }

  const diskPath = resolvePersistencePath(env);
  if (diskPath && fs.existsSync(diskPath)) {
    try {
      const raw = fs.readFileSync(diskPath, "utf8");
      const parsed = JSON.parse(raw) as DevCmsState;
      if (parsed && Array.isArray(parsed.roles) && Array.isArray(parsed.projects)) {
        memoryStores.set(key, parsed);
        return parsed;
      }
    } catch {
      // Rebuild cleanly from verified defaults if dev JSON is corrupted
    }
  }

  existing = buildInitialState();
  memoryStores.set(key, existing);
  return existing;
}

export function persistDevCmsStore(env: BackendEnv): void {
  if (env.nodeEnv === "production" || !env.allowDevLocalFallback) {
    return;
  }
  const diskPath = resolvePersistencePath(env);
  if (!diskPath) return;
  const state = getDevCmsStore(env);
  fs.mkdirSync(path.dirname(diskPath), { recursive: true });
  fs.writeFileSync(diskPath, JSON.stringify(state, null, 2), "utf8");
}

export function resetDevCmsStore(env?: BackendEnv): void {
  if (env) {
    memoryStores.delete(resolveStoreKey(env));
    return;
  }
  memoryStores.clear();
}

export function markDevCatalogMutated(env: BackendEnv): void {
  const store = getDevCmsStore(env);
  store.catalogMutated = true;
}

export function hasDevCatalogMutations(env: BackendEnv): boolean {
  // Never let offline dev-store mutations shadow live Supabase unless explicitly enabled in dev mode without service_role.
  if (
    env.nodeEnv === "production" ||
    !env.allowDevLocalFallback ||
    env.supabaseServiceRoleKey
  ) {
    return false;
  }
  return Boolean(getDevCmsStore(env).catalogMutated);
}

export function addDevActivityLog(
  env: BackendEnv,
  entry: Omit<AdminActivityLogDto, "id" | "createdAt">,
): void {
  const store = getDevCmsStore(env);
  store.activityLogs.unshift({
    id: crypto.randomUUID(),
    ...entry,
    createdAt: new Date().toISOString(),
  });
  if (store.activityLogs.length > 100) {
    store.activityLogs.length = 100;
  }
  persistDevCmsStore(env);
}

export function listDevActivityLogs(
  env: BackendEnv,
  limit = 20,
): AdminActivityLogDto[] {
  return getDevCmsStore(env).activityLogs.slice(0, limit);
}

export function addDevContactMessage(
  env: BackendEnv,
  msg: {
    id: string;
    senderName: string;
    senderEmail: string;
    subject: string;
    message: string;
    submissionStatus: SubmissionLifecycleStatus;
    emailStatus: NotificationChannelStatus;
    emailProviderId?: string | null;
    emailError?: string | null;
    attachments?: ContactAttachmentDto[];
    createdAt: string;
  },
): void {
  const store = getDevCmsStore(env);
  store.messages.unshift({
    id: msg.id,
    senderName: msg.senderName,
    senderEmail: msg.senderEmail,
    subject: msg.subject,
    message: msg.message,
    status: "new",
    submissionStatus: msg.submissionStatus,
    emailStatus: msg.emailStatus,
    emailProviderId: msg.emailProviderId ?? null,
    emailError: msg.emailError ?? null,
    attachments: msg.attachments ?? [],
    createdAt: msg.createdAt,
    readAt: null,
    archivedAt: null,
  });
  if (store.messages.length > 150) {
    store.messages.length = 150;
  }
  persistDevCmsStore(env);
}

export function updateDevContactMessageDelivery(
  env: BackendEnv,
  id: string,
  patch: {
    submissionStatus: SubmissionLifecycleStatus;
    emailStatus: NotificationChannelStatus;
    emailProviderId?: string | null;
    emailError?: string | null;
  },
): void {
  const store = getDevCmsStore(env);
  const found = store.messages.find((m) => m.id === id);
  if (!found) return;
  found.submissionStatus = patch.submissionStatus;
  found.emailStatus = patch.emailStatus;
  found.emailProviderId = patch.emailProviderId ?? null;
  found.emailError = patch.emailError ?? null;
  persistDevCmsStore(env);
}

export function computeDevRoleResources(env: BackendEnv): RoleResourceDto[] {
  const store = getDevCmsStore(env);
  const resources: RoleResourceDto[] = [];

  for (const project of store.projects) {
    if (project.isPublished === false) continue;
    const roleIds = project.relatedRoleIds ?? [];
    if (roleIds.length === 0) continue;
    resources.push({
      id: `res-${project.id}`,
      roleIds,
      type: "project",
      title: project.title,
      description: project.shortDescription,
      thumbnailUrl: project.screenshots[0] ?? null,
      projectId: project.id,
      technologies: project.technologies,
    });
  }

  for (const cert of store.certificates) {
    if (cert.isPublished === false) continue;
    const roleIds = cert.relatedRoleIds ?? [];
    if (roleIds.length === 0) continue;
    resources.push({
      id: `res-cert-${cert.id}`,
      roleIds,
      type: "certificate",
      title: cert.name,
      description: cert.focusTag,
      certificateId: cert.id,
      meta: cert.issuer,
    });
  }

  for (const role of store.roles) {
    if (role.isPublished === false) continue;
    for (const ext of role.externalLinks ?? []) {
      resources.push({
        id: `res-ext-${role.id}-${ext.id}`,
        roleIds: [role.id],
        type: ext.type,
        title: ext.title,
        description: ext.description,
        url: ext.url,
        meta: ext.meta,
      });
    }
  }

  return resources;
}

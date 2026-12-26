import type {
  ProjectSlug,
  RoleDto,
  RoleExternalLink,
  RoleResourceDto,
  RoleResourceType,
  RoleSlug,
  RoleToolItem,
} from "@portfolio/shared-types";
import type { BackendEnv } from "../../config/env.js";
import { getSupabaseReadClient } from "../../database/supabaseAdmin.js";
import { resolvePublicAssetUrl } from "../../common/storageUrl.js";
import {
  computeDevRoleResources,
  getDevCmsStore,
  hasDevCatalogMutations,
} from "../../services/devCmsStore.js";

const ROLE_ICON_MAP: Record<string, RoleDto["icon"]> = {
  "ui-ux": "palette",
  palette: "palette",
  "full-stack": "code",
  code: "code",
  "software-dev": "laptop",
  laptop: "laptop",
  "ai-engineer": "cpu",
  cpu: "cpu",
};

interface SkillRow {
  skill_name?: string;
  display_order?: number;
}

interface JoinedProject {
  slug?: string;
  title?: string;
  short_caption?: string;
  tech_stack?: unknown;
  thumbnail_storage_path?: string | null;
  is_published?: boolean;
}

interface RoleProjectJoinRow {
  resource_kind?: string;
  display_order?: number;
  projects?: JoinedProject | JoinedProject[] | null;
}

interface JoinedCert {
  slug?: string;
  title?: string;
  issuer?: string;
  summary?: string;
  is_published?: boolean;
}

interface RoleCertJoinRow {
  display_order?: number;
  certificates?: JoinedCert | JoinedCert[] | null;
}

interface JoinedTech {
  slug?: string;
  name?: string;
  icon_key?: string;
  logo_storage_bucket?: string | null;
  logo_storage_path?: string | null;
  is_published?: boolean;
}

interface TechRoleJoinRow {
  display_order?: number;
  technologies?: JoinedTech | JoinedTech[] | null;
}

function pickSingle<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

export async function listRolesWithResources(env: BackendEnv): Promise<{
  roles: RoleDto[];
  resources: RoleResourceDto[];
  source: "supabase" | "fallback";
}> {
  const supabase = getSupabaseReadClient(env);
  if (!supabase || hasDevCatalogMutations(env)) {
    const store = getDevCmsStore(env);
    const publishedRoles = [...store.roles]
      .filter((r) => r.isPublished !== false)
      .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));

    return {
      roles: publishedRoles,
      resources: computeDevRoleResources(env),
      source: "fallback",
    };
  }

  const { data, error } = await supabase
    .from("roles")
    .select(
      "slug,title,short_title,tagline,description,illustration_key,image_storage_bucket,image_storage_path,tools_config,external_links,is_published,display_order,role_skills(skill_name,display_order),role_projects(resource_kind,display_order,projects(slug,title,short_caption,tech_stack,thumbnail_storage_path,is_published)),role_certificates(display_order,certificates(slug,title,issuer,summary,is_published)),technology_roles(display_order,technologies(slug,name,icon_key,logo_storage_bucket,logo_storage_path,is_published))",
    )
    .eq("is_published", true)
    .order("display_order", { ascending: true });

  if (error || !data) {
    if (error) {
      console.error(
        `[portfolio-backend/roles] Supabase read failed: ${error.message}`,
      );
    }
    const store = getDevCmsStore(env);
    return {
      roles: store.roles.filter((r) => r.isPublished !== false),
      resources: computeDevRoleResources(env),
      source: "fallback",
    };
  }

  const resourcesById = new Map<string, RoleResourceDto>();
  const roles: RoleDto[] = data.map((row) => {
    const slug = row.slug as RoleSlug;
    const rawSkills = Array.isArray(row.role_skills) ? (row.role_skills as SkillRow[]) : [];
    const skills = [...rawSkills]
      .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0))
      .map((s) => s.skill_name ?? "")
      .filter(Boolean);

    // Prefer normalized technology_roles join rows when present; fall back to tools_config JSONB
    const joinedTechs = Array.isArray(row.technology_roles)
      ? (row.technology_roles as TechRoleJoinRow[])
      : [];
    const activeJoinedTools: RoleToolItem[] = [...joinedTechs]
      .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0))
      .flatMap((tr) => {
        const tech = pickSingle(tr.technologies);
        if (!tech?.name || tech.is_published === false) return [];
        const logoUrl = resolvePublicAssetUrl(
          env.supabaseUrl,
          tech.logo_storage_bucket || "portfolio-assets",
          tech.logo_storage_path,
        );
        return [
          {
            name: tech.name,
            iconKey: tech.icon_key ?? tech.slug ?? "code",
            ...(logoUrl ? { logoUrl } : {}),
          },
        ];
      });

    const fallbackToolItems = Array.isArray(row.tools_config)
      ? (row.tools_config as RoleToolItem[])
      : [];
    const toolItems = activeJoinedTools.length > 0 ? activeJoinedTools : fallbackToolItems;

    const assignedProjectIds: ProjectSlug[] = [];
    const roleProjects = Array.isArray(row.role_projects)
      ? (row.role_projects as RoleProjectJoinRow[])
      : [];
    for (const rp of [...roleProjects].sort(
      (a, b) => (a.display_order ?? 0) - (b.display_order ?? 0),
    )) {
      const proj = pickSingle(rp.projects);
      if (!proj?.slug || proj.is_published === false) continue;
      assignedProjectIds.push(proj.slug as ProjectSlug);
      const key = `project:${proj.slug}`;
      const existing = resourcesById.get(key);
      if (existing) {
        if (!existing.roleIds.includes(slug)) {
          existing.roleIds.push(slug);
        }
      } else {
        const resType: RoleResourceType =
          rp.resource_kind === "figma" ||
          rp.resource_kind === "github" ||
          rp.resource_kind === "pdf"
            ? rp.resource_kind
            : "project";
        resourcesById.set(key, {
          id: `res-${proj.slug}`,
          roleIds: [slug],
          type: resType,
          title: proj.title ?? proj.slug,
          description: proj.short_caption ?? undefined,
          thumbnailUrl: resolvePublicAssetUrl(
            env.supabaseUrl,
            "project-assets",
            proj.thumbnail_storage_path,
          ),
          projectId: proj.slug as ProjectSlug,
          technologies: Array.isArray(proj.tech_stack) ? (proj.tech_stack as string[]) : [],
        });
      }
    }

    const assignedCertificateIds: string[] = [];
    const roleCerts = Array.isArray(row.role_certificates)
      ? (row.role_certificates as RoleCertJoinRow[])
      : [];
    for (const rc of [...roleCerts].sort(
      (a, b) => (a.display_order ?? 0) - (b.display_order ?? 0),
    )) {
      const cert = pickSingle(rc.certificates);
      if (!cert?.slug || cert.is_published === false) continue;
      assignedCertificateIds.push(cert.slug);
      const key = `cert:${cert.slug}`;
      const existing = resourcesById.get(key);
      if (existing) {
        if (!existing.roleIds.includes(slug)) {
          existing.roleIds.push(slug);
        }
      } else {
        resourcesById.set(key, {
          id: `res-cert-${cert.slug}`,
          roleIds: [slug],
          type: "certificate",
          title: cert.title ?? cert.slug,
          description: cert.summary ?? undefined,
          certificateId: cert.slug,
          meta: cert.issuer ?? undefined,
        });
      }
    }

    const externalLinks = Array.isArray(row.external_links)
      ? (row.external_links as RoleExternalLink[])
      : [];
    for (const ext of externalLinks) {
      if (!ext?.url || !ext?.title) continue;
      resourcesById.set(`ext:${slug}:${ext.id}`, {
        id: `res-ext-${slug}-${ext.id}`,
        roleIds: [slug],
        type: ext.type,
        title: ext.title,
        description: ext.description,
        url: ext.url,
        meta: ext.meta,
      });
    }

    const assignedTechnologyIds = [...joinedTechs]
      .map((tr) => pickSingle(tr.technologies)?.slug)
      .filter((s): s is string => Boolean(s));

    return {
      id: slug,
      title: row.title,
      shortTitle: row.short_title,
      tagline: row.tagline ?? "",
      icon: ROLE_ICON_MAP[row.illustration_key] ?? "code",
      imageUrl: resolvePublicAssetUrl(
        env.supabaseUrl,
        row.image_storage_bucket || "portfolio-assets",
        row.image_storage_path,
      ),
      overview: row.description,
      isPublished: row.is_published !== false,
      displayOrder: row.display_order ?? 0,
      skills,
      tools: toolItems.map((t) => t.name),
      toolCategories:
        toolItems.length > 0 ? [{ category: "Stack & Tools", items: toolItems }] : [],
      externalLinks,
      assignedProjectIds,
      assignedCertificateIds,
      assignedTechnologyIds,
    };
  });

  return {
    roles,
    resources: Array.from(resourcesById.values()),
    source: "supabase",
  };
}

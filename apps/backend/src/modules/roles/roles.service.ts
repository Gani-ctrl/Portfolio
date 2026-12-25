import type {
  ProjectSlug,
  RoleDto,
  RoleResourceDto,
  RoleResourceType,
  RoleSlug,
  RoleToolItem,
} from "@portfolio/shared-types";
import type { BackendEnv } from "../../config/env.js";
import { getSupabaseAdminClient } from "../../database/supabaseAdmin.js";
import { FALLBACK_ROLES, FALLBACK_ROLE_RESOURCES } from "../../data/fallbackCatalog.js";

const ROLE_ICON_MAP: Record<string, RoleDto["icon"]> = {
  "ui-ux": "palette",
  "full-stack": "code",
  "software-dev": "laptop",
  "ai-engineer": "cpu",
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

function pickSingle<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

export async function listRolesWithResources(env: BackendEnv): Promise<{
  roles: RoleDto[];
  resources: RoleResourceDto[];
  source: "supabase" | "fallback";
}> {
  const supabase = getSupabaseAdminClient(env);
  if (!supabase) {
    return {
      roles: FALLBACK_ROLES,
      resources: FALLBACK_ROLE_RESOURCES,
      source: "fallback",
    };
  }

  const { data, error } = await supabase
    .from("roles")
    .select(
      "slug,title,short_title,description,illustration_key,tools_config,display_order,role_skills(skill_name,display_order),role_projects(resource_kind,display_order,projects(slug,title,short_caption,tech_stack,is_published)),role_certificates(display_order,certificates(slug,title,issuer,summary,is_published))",
    )
    .eq("is_published", true)
    .order("display_order", { ascending: true });

  if (error || !data || data.length === 0) {
    return {
      roles: FALLBACK_ROLES,
      resources: FALLBACK_ROLE_RESOURCES,
      source: "fallback",
    };
  }

  const resourcesById = new Map<string, RoleResourceDto>();
  const roles: RoleDto[] = data.map((row) => {
    const slug = row.slug as RoleSlug;
    const fallbackRole = FALLBACK_ROLES.find((r) => r.id === slug);

    const rawSkills = Array.isArray(row.role_skills) ? (row.role_skills as SkillRow[]) : [];
    const skills = [...rawSkills]
      .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0))
      .map((s) => s.skill_name ?? "")
      .filter(Boolean);

    const toolItems = Array.isArray(row.tools_config)
      ? (row.tools_config as RoleToolItem[])
      : [];

    const roleProjects = Array.isArray(row.role_projects)
      ? (row.role_projects as RoleProjectJoinRow[])
      : [];
    for (const rp of [...roleProjects].sort(
      (a, b) => (a.display_order ?? 0) - (b.display_order ?? 0),
    )) {
      const proj = pickSingle(rp.projects);
      if (!proj?.slug || proj.is_published === false) continue;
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
          projectId: proj.slug as ProjectSlug,
          technologies: Array.isArray(proj.tech_stack) ? (proj.tech_stack as string[]) : [],
        });
      }
    }

    const roleCerts = Array.isArray(row.role_certificates)
      ? (row.role_certificates as RoleCertJoinRow[])
      : [];
    for (const rc of [...roleCerts].sort(
      (a, b) => (a.display_order ?? 0) - (b.display_order ?? 0),
    )) {
      const cert = pickSingle(rc.certificates);
      if (!cert?.slug || cert.is_published === false) continue;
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

    return {
      id: slug,
      title: row.title,
      shortTitle: row.short_title,
      icon: ROLE_ICON_MAP[row.illustration_key] ?? fallbackRole?.icon ?? "code",
      overview: row.description,
      skills: skills.length > 0 ? skills : (fallbackRole?.skills ?? []),
      tools:
        toolItems.length > 0
          ? toolItems.map((t) => t.name)
          : (fallbackRole?.tools ?? []),
      toolCategories:
        toolItems.length > 0
          ? [{ category: "Stack & Tools", items: toolItems }]
          : (fallbackRole?.toolCategories ?? []),
    };
  });

  const resources = Array.from(resourcesById.values());
  return {
    roles,
    resources: resources.length > 0 ? resources : FALLBACK_ROLE_RESOURCES,
    source: "supabase",
  };
}

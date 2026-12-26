import type { RoleDto, RoleExternalLink } from "@portfolio/shared-types";
import { roleUpsertSchema } from "@portfolio/validation";
import type { BackendEnv } from "../../config/env.js";
import {
  assertSupabaseWriteOk,
  requireSupabaseAdminClient,
} from "../../database/supabaseAdmin.js";
import { HttpError } from "../../middleware/errorHandler.js";
import { recordAdminActivity } from "../../services/activityLog.service.js";
import {
  getDevCmsStore,
  markDevCatalogMutated,
  persistDevCmsStore,
} from "../../services/devCmsStore.js";

const ICON_TO_ILLUSTRATION: Record<RoleDto["icon"], string> = {
  palette: "ui-ux",
  code: "full-stack",
  laptop: "software-dev",
  cpu: "ai-engineer",
};

const ILLUSTRATION_TO_ICON: Record<string, RoleDto["icon"]> = {
  "ui-ux": "palette",
  palette: "palette",
  "full-stack": "code",
  code: "code",
  "software-dev": "laptop",
  laptop: "laptop",
  "ai-engineer": "cpu",
  cpu: "cpu",
};

export async function listAdminRoles(env: BackendEnv): Promise<{
  roles: RoleDto[];
  source: "supabase" | "fallback";
}> {
  const supabase = requireSupabaseAdminClient(env, "list roles");
  if (!supabase) {
    const store = getDevCmsStore(env);
    return {
      roles: [...store.roles].sort(
        (a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0),
      ),
      source: "fallback",
    };
  }

  const { data, error } = await supabase
    .from("roles")
    .select(
      "slug,title,short_title,tagline,description,illustration_key,tools_config,external_links,is_published,display_order,role_skills(skill_name,display_order),role_projects(display_order,projects(slug)),role_certificates(display_order,certificates(slug)),technology_roles(display_order,technologies(slug,name,icon_key))",
    )
    .order("display_order", { ascending: true });

  if (error || !data) {
    throw new HttpError(502, "Failed to load roles from Supabase.");
  }

  const roles: RoleDto[] = data.map((row) => {
    const rawSkills = Array.isArray(row.role_skills) ? row.role_skills : [];
    const skills = [...rawSkills]
      .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0))
      .map((s) => String(s.skill_name ?? ""))
      .filter(Boolean);

    const assignedProjectIds = (Array.isArray(row.role_projects) ? row.role_projects : [])
      .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0))
      .map((rp) => {
        const p = Array.isArray(rp.projects) ? rp.projects[0] : rp.projects;
        return p?.slug ?? "";
      })
      .filter(Boolean);

    const assignedCertificateIds = (
      Array.isArray(row.role_certificates) ? row.role_certificates : []
    )
      .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0))
      .map((rc) => {
        const c = Array.isArray(rc.certificates) ? rc.certificates[0] : rc.certificates;
        return c?.slug ?? "";
      })
      .filter(Boolean);

    const joinedTechs = (
      Array.isArray(row.technology_roles) ? row.technology_roles : []
    ).sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0));

    const toolItems = joinedTechs
      .map((tr) => {
        const t = Array.isArray(tr.technologies)
          ? tr.technologies[0]
          : tr.technologies;
        return t?.name ? { name: t.name, iconKey: t.icon_key ?? t.slug } : null;
      })
      .filter((t): t is { name: string; iconKey: string } => Boolean(t));

    const assignedTechnologyIds = joinedTechs
      .map((tr) => {
        const t = Array.isArray(tr.technologies)
          ? tr.technologies[0]
          : tr.technologies;
        return t?.slug ?? "";
      })
      .filter(Boolean);

    return {
      id: row.slug,
      title: row.title,
      shortTitle: row.short_title,
      tagline: row.tagline ?? "",
      icon: ILLUSTRATION_TO_ICON[row.illustration_key] ?? "code",
      overview: row.description,
      isPublished: row.is_published !== false,
      displayOrder: row.display_order ?? 0,
      skills,
      tools: toolItems.map((t) => t.name),
      toolCategories:
        toolItems.length > 0 ? [{ category: "Stack & Tools", items: toolItems }] : [],
      externalLinks: Array.isArray(row.external_links)
        ? (row.external_links as RoleExternalLink[])
        : [],
      assignedProjectIds,
      assignedCertificateIds,
      assignedTechnologyIds,
    };
  });

  return { roles, source: "supabase" };
}

export async function upsertAdminRole(
  env: BackendEnv,
  payload: unknown,
  actorUsername: string,
  targetSlug?: string,
): Promise<RoleDto> {
  const rawObj =
    payload && typeof payload === "object"
      ? { ...(payload as Record<string, unknown>) }
      : {};
  if (targetSlug && !rawObj.id) {
    rawObj.id = targetSlug;
  }
  const parsed = roleUpsertSchema.safeParse(rawObj);
  if (!parsed.success) {
    throw new HttpError(
      400,
      parsed.error.issues[0]?.message ?? "Invalid role payload.",
    );
  }
  const input = parsed.data;
  const lookupSlug = targetSlug ?? input.id;

  const supabase = requireSupabaseAdminClient(env, "save role");
  if (!supabase) {
    const store = getDevCmsStore(env);
    const allTechs = store.techCategories.flatMap((c) => c.items);
    const matchedTechs = input.assignedTechnologyIds
      .map((tid) => allTechs.find((t) => t.id === tid))
      .filter((t): t is NonNullable<typeof t> => Boolean(t));

    const toolItems = matchedTechs.map((t) => ({
      name: t.name,
      iconKey: t.iconKey,
      ...(t.logoUrl ? { logoUrl: t.logoUrl } : {}),
    }));

    const dto: RoleDto = {
      id: input.id,
      title: input.title,
      shortTitle: input.shortTitle,
      tagline: input.tagline || `${input.title} expertise & selected deliverables.`,
      icon: input.icon,
      overview: input.overview,
      isPublished: input.isPublished,
      displayOrder: input.displayOrder,
      skills: input.skills,
      tools: toolItems.map((t) => t.name),
      toolCategories:
        toolItems.length > 0 ? [{ category: "Stack & Tools", items: toolItems }] : [],
      externalLinks: input.externalLinks,
      assignedProjectIds: input.assignedProjectIds,
      assignedCertificateIds: input.assignedCertificateIds,
      assignedTechnologyIds: input.assignedTechnologyIds,
    };

    const existingIdx = store.roles.findIndex((r) => r.id === lookupSlug);
    if (existingIdx >= 0) {
      store.roles[existingIdx] = dto;
    } else {
      store.roles.push(dto);
    }

    // Keep reciprocal project/certificate/tech role references aligned in dev store
    for (const p of store.projects) {
      const roles = new Set(p.relatedRoleIds ?? []);
      roles.delete(lookupSlug);
      if (input.assignedProjectIds.includes(p.id)) roles.add(input.id);
      p.relatedRoleIds = Array.from(roles);
    }
    for (const c of store.certificates) {
      const roles = new Set(c.relatedRoleIds ?? []);
      roles.delete(lookupSlug);
      if (input.assignedCertificateIds.includes(c.id)) roles.add(input.id);
      c.relatedRoleIds = Array.from(roles);
    }
    for (const t of allTechs) {
      const roles = new Set(t.relatedRoleIds ?? []);
      roles.delete(lookupSlug);
      if (input.assignedTechnologyIds.includes(t.id)) roles.add(input.id);
      t.relatedRoleIds = Array.from(roles);
    }

    markDevCatalogMutated(env);
    persistDevCmsStore(env);
    await recordAdminActivity(env, {
      actorUsername,
      action: existingIdx >= 0 ? "update_role" : "create_role",
      entityType: "role",
      entityId: dto.id,
      summary: `${existingIdx >= 0 ? "Updated" : "Created"} role "${dto.title}".`,
    });
    return dto;
  }

  // Supabase PostgreSQL upsert + join table sync
  const { data: techRows } = await supabase
    .from("technologies")
    .select("id,slug,name,icon_key")
    .in(
      "slug",
      input.assignedTechnologyIds.length > 0
        ? input.assignedTechnologyIds
        : ["__none__"],
    );

  const orderedTechRows = input.assignedTechnologyIds
    .map((slug) => (techRows ?? []).find((t) => t.slug === slug))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  const toolsConfig = orderedTechRows.map((t) => ({
    name: t.name,
    iconKey: t.icon_key,
  }));

  const { data: existingRole } = await supabase
    .from("roles")
    .select("id")
    .eq("slug", lookupSlug)
    .maybeSingle();

  let roleUuid: string;
  if (existingRole) {
    const { error: updErr } = await supabase
      .from("roles")
      .update({
        slug: input.id,
        title: input.title,
        short_title: input.shortTitle,
        tagline: input.tagline || `${input.title} expertise and selected work.`,
        description: input.overview,
        illustration_key: ICON_TO_ILLUSTRATION[input.icon],
        tools_config: toolsConfig,
        external_links: input.externalLinks,
        is_published: input.isPublished,
        display_order: input.displayOrder,
      })
      .eq("id", existingRole.id);
    if (updErr) {
      throw new HttpError(400, `Could not update role: ${updErr.message}`);
    }
    roleUuid = existingRole.id;
  } else {
    const { data: insData, error: insErr } = await supabase
      .from("roles")
      .insert({
        slug: input.id,
        title: input.title,
        short_title: input.shortTitle,
        tagline: input.tagline || `${input.title} expertise and selected work.`,
        description: input.overview,
        illustration_key: ICON_TO_ILLUSTRATION[input.icon],
        tools_config: toolsConfig,
        external_links: input.externalLinks,
        is_published: input.isPublished,
        display_order: input.displayOrder,
      })
      .select("id")
      .single();
    if (insErr || !insData) {
      throw new HttpError(400, `Could not create role: ${insErr?.message ?? "unknown"}`);
    }
    roleUuid = insData.id;
  }

  // Replace role_skills cleanly
  const { error: delSkillsErr } = await supabase
    .from("role_skills")
    .delete()
    .eq("role_id", roleUuid);
  assertSupabaseWriteOk(delSkillsErr, "clear role skills");
  if (input.skills.length > 0) {
    const { error: insSkillsErr } = await supabase.from("role_skills").insert(
      input.skills.map((skill, idx) => ({
        role_id: roleUuid,
        skill_name: skill,
        display_order: idx + 1,
      })),
    );
    assertSupabaseWriteOk(insSkillsErr, "save role skills");
  }

  // Replace technology_roles cleanly
  const { error: delTechErr } = await supabase
    .from("technology_roles")
    .delete()
    .eq("role_id", roleUuid);
  assertSupabaseWriteOk(delTechErr, "clear role technologies");
  if (orderedTechRows.length > 0) {
    const { error: insTechErr } = await supabase.from("technology_roles").insert(
      orderedTechRows.map((t, idx) => ({
        role_id: roleUuid,
        technology_id: t.id,
        display_order: idx,
      })),
    );
    assertSupabaseWriteOk(insTechErr, "save role technologies");
  }

  // Replace role_projects links cleanly without touching projects table
  const { error: delProjErr } = await supabase
    .from("role_projects")
    .delete()
    .eq("role_id", roleUuid);
  assertSupabaseWriteOk(delProjErr, "clear role project links");
  if (input.assignedProjectIds.length > 0) {
    const { data: projRows, error: projLookupErr } = await supabase
      .from("projects")
      .select("id,slug")
      .in("slug", input.assignedProjectIds);
    assertSupabaseWriteOk(projLookupErr, "lookup projects for role");
    const orderedProjs = input.assignedProjectIds
      .map((slug) => (projRows ?? []).find((p) => p.slug === slug))
      .filter((p): p is NonNullable<typeof p> => Boolean(p));
    if (orderedProjs.length > 0) {
      const { error: insProjErr } = await supabase.from("role_projects").insert(
        orderedProjs.map((p, idx) => ({
          role_id: roleUuid,
          project_id: p.id,
          resource_kind: "project",
          display_order: idx + 1,
        })),
      );
      assertSupabaseWriteOk(insProjErr, "save role project links");
    }
  }

  // Replace role_certificates links cleanly without touching certificates table
  const { error: delCertErr } = await supabase
    .from("role_certificates")
    .delete()
    .eq("role_id", roleUuid);
  assertSupabaseWriteOk(delCertErr, "clear role certificate links");
  if (input.assignedCertificateIds.length > 0) {
    const { data: certRows, error: certLookupErr } = await supabase
      .from("certificates")
      .select("id,slug")
      .in("slug", input.assignedCertificateIds);
    assertSupabaseWriteOk(certLookupErr, "lookup certificates for role");
    const orderedCerts = input.assignedCertificateIds
      .map((slug) => (certRows ?? []).find((c) => c.slug === slug))
      .filter((c): c is NonNullable<typeof c> => Boolean(c));
    if (orderedCerts.length > 0) {
      const { error: insCertErr } = await supabase.from("role_certificates").insert(
        orderedCerts.map((c, idx) => ({
          role_id: roleUuid,
          certificate_id: c.id,
          display_order: idx + 1,
        })),
      );
      assertSupabaseWriteOk(insCertErr, "save role certificate links");
    }
  }

  await recordAdminActivity(env, {
    actorUsername,
    action: existingRole ? "update_role" : "create_role",
    entityType: "role",
    entityId: input.id,
    summary: `${existingRole ? "Updated" : "Created"} role "${input.title}".`,
  });

  const { roles } = await listAdminRoles(env);
  return roles.find((r) => r.id === input.id) ?? roles[0];
}

export async function deleteAdminRole(
  env: BackendEnv,
  slug: string,
  actorUsername: string,
): Promise<void> {
  const supabase = requireSupabaseAdminClient(env, "delete role");
  if (!supabase) {
    const store = getDevCmsStore(env);
    const idx = store.roles.findIndex((r) => r.id === slug);
    if (idx < 0) {
      throw new HttpError(404, `Role "${slug}" not found.`);
    }
    const [removed] = store.roles.splice(idx, 1);

    // Strip ONLY the role assignment ID; preserve all projects, certs, and technologies!
    for (const p of store.projects) {
      if (p.relatedRoleIds) {
        p.relatedRoleIds = p.relatedRoleIds.filter((rId) => rId !== slug);
      }
    }
    for (const c of store.certificates) {
      if (c.relatedRoleIds) {
        c.relatedRoleIds = c.relatedRoleIds.filter((rId) => rId !== slug);
      }
    }
    for (const cat of store.techCategories) {
      for (const item of cat.items) {
        if (item.relatedRoleIds) {
          item.relatedRoleIds = item.relatedRoleIds.filter((rId) => rId !== slug);
        }
      }
    }

    markDevCatalogMutated(env);
    persistDevCmsStore(env);
    await recordAdminActivity(env, {
      actorUsername,
      action: "delete_role",
      entityType: "role",
      entityId: slug,
      summary: `Deleted role "${removed.title}" (projects, certificates, and technologies preserved).`,
    });
    return;
  }

  // ON DELETE CASCADE only deletes join rows in role_skills / role_projects / role_certificates / technology_roles;
  // parent projects, certificates, and technologies remain untouched.
  const { error, data } = await supabase
    .from("roles")
    .delete()
    .eq("slug", slug)
    .select("title")
    .maybeSingle();

  if (error || !data) {
    throw new HttpError(404, `Role "${slug}" could not be deleted or was not found.`);
  }

  await recordAdminActivity(env, {
    actorUsername,
    action: "delete_role",
    entityType: "role",
    entityId: slug,
    summary: `Deleted role "${data.title}" (shared resources preserved).`,
  });
}

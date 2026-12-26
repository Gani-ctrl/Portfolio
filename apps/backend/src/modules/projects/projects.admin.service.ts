import type { ProjectDto, ProjectMediaItem, RoleSlug } from "@portfolio/shared-types";
import { projectUpsertSchema } from "@portfolio/validation";
import type { BackendEnv } from "../../config/env.js";
import {
  assertSupabaseWriteOk,
  requireSupabaseAdminClient,
} from "../../database/supabaseAdmin.js";
import { resolvePublicAssetUrl } from "../../common/storageUrl.js";
import { HttpError } from "../../middleware/errorHandler.js";
import { recordAdminActivity } from "../../services/activityLog.service.js";
import {
  getDevCmsStore,
  markDevCatalogMutated,
  persistDevCmsStore,
} from "../../services/devCmsStore.js";

const KNOWN_THEMES = new Map<string, ProjectDto["visualTheme"]>([
  ["unverse", "unverse"],
  ["edgefnf", "edgefnf"],
  ["smartinsight", "smartinsight"],
  ["taskflow", "taskflow"],
  ["memory-hunt", "memory-hunt"],
  ["mern-job-portal", "job-portal"],
]);

export async function listAdminProjects(env: BackendEnv): Promise<{
  projects: ProjectDto[];
  source: "supabase" | "fallback";
}> {
  const supabase = requireSupabaseAdminClient(env, "list projects");
  if (!supabase) {
    const store = getDevCmsStore(env);
    return {
      projects: [...store.projects].sort(
        (a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0),
      ),
      source: "fallback",
    };
  }

  const { data, error } = await supabase
    .from("projects")
    .select(
      "slug,title,subtitle,category_label,short_caption,summary,overview,highlights,tech_stack,skills,thumbnail_storage_path,github_url,live_url,docs_url,case_study_url,is_featured,is_published,display_order,project_media(id,media_type,storage_bucket,storage_path,caption,display_order,is_public),role_projects(roles(slug))",
    )
    .order("display_order", { ascending: true });

  if (error || !data) {
    throw new HttpError(502, "Failed to load projects from Supabase.");
  }

  const projects: ProjectDto[] = data.map((row) => {
    const mediaRows = Array.isArray(row.project_media) ? row.project_media : [];
    const sortedMedia = [...mediaRows].sort(
      (a, b) => (a.display_order ?? 0) - (b.display_order ?? 0),
    );

    const screenshots = sortedMedia
      .filter((m) => m.media_type === "thumbnail" || m.media_type === "screenshot")
      .map((m) =>
        resolvePublicAssetUrl(
          env.supabaseUrl,
          m.storage_bucket || "project-assets",
          m.storage_path,
        ),
      )
      .filter((u): u is string => Boolean(u));

    const thumbFallback = resolvePublicAssetUrl(
      env.supabaseUrl,
      "project-assets",
      row.thumbnail_storage_path,
    );
    if (thumbFallback && !screenshots.includes(thumbFallback)) {
      screenshots.unshift(thumbFallback);
    }

    const media: ProjectMediaItem[] = sortedMedia.flatMap((m) => {
      const url = resolvePublicAssetUrl(
        env.supabaseUrl,
        m.storage_bucket || "project-assets",
        m.storage_path,
      );
      if (!url) return [];
      return [
        {
          id: m.id,
          url,
          caption: m.caption ?? null,
          mediaType: m.media_type as ProjectMediaItem["mediaType"],
          sortOrder: m.display_order ?? 0,
        },
      ];
    });

    const relatedRoleIds: RoleSlug[] = Array.isArray(row.role_projects)
      ? row.role_projects
          .map((rp) => {
            const r = Array.isArray(rp.roles) ? rp.roles[0] : rp.roles;
            return r?.slug as RoleSlug | undefined;
          })
          .filter((s): s is RoleSlug => Boolean(s))
      : [];

    return {
      id: row.slug,
      title: row.title,
      shortTitle: row.title.split("—")[0]?.trim() || row.title,
      subtitle: row.subtitle ?? "",
      category: row.category_label,
      shortDescription: row.short_caption,
      description: row.summary,
      featured: Boolean(row.is_featured),
      isPublished: row.is_published !== false,
      displayOrder: row.display_order ?? 0,
      technologies: Array.isArray(row.tech_stack) ? (row.tech_stack as string[]) : [],
      skills: Array.isArray(row.skills) ? (row.skills as string[]) : [],
      verifiedHighlights: Array.isArray(row.highlights) ? (row.highlights as string[]) : [],
      documentationSummary: row.overview,
      screenshots,
      media,
      githubUrl: row.github_url ?? null,
      liveUrl: row.live_url ?? null,
      documentationUrl: row.docs_url ?? null,
      caseStudyUrl: row.case_study_url ?? null,
      relatedRoleIds,
      visualTheme: KNOWN_THEMES.get(row.slug) ?? "custom",
    };
  });

  return { projects, source: "supabase" };
}

export async function upsertAdminProject(
  env: BackendEnv,
  payload: unknown,
  actorUsername: string,
  targetSlug?: string,
): Promise<ProjectDto> {
  const raw =
    payload && typeof payload === "object"
      ? { ...(payload as Record<string, unknown>) }
      : {};
  if (targetSlug && !raw.id) {
    raw.id = targetSlug;
  }
  const parsed = projectUpsertSchema.safeParse(raw);
  if (!parsed.success) {
    throw new HttpError(
      400,
      parsed.error.issues[0]?.message ?? "Invalid project data.",
    );
  }
  const input = parsed.data;
  const lookupSlug = targetSlug ?? input.id;

  const cleanScreenshots = input.screenshots.filter(Boolean);
  const mediaList: ProjectMediaItem[] =
    input.media && input.media.length > 0
      ? input.media
      : cleanScreenshots.map((url, idx) => ({
          id: `media-${idx + 1}`,
          url,
          caption: idx === 0 ? `${input.title} preview` : null,
          mediaType: idx === 0 ? ("thumbnail" as const) : ("screenshot" as const),
          sortOrder: idx,
        }));

  const supabase = requireSupabaseAdminClient(env, "save project");
  if (!supabase) {
    const store = getDevCmsStore(env);
    const dto: ProjectDto = {
      id: input.id,
      title: input.title,
      shortTitle: input.shortTitle || input.title.split("—")[0]?.trim() || input.title,
      subtitle: input.subtitle || input.category,
      category: input.category,
      shortDescription: input.shortDescription,
      description: input.description,
      featured: input.featured,
      isPublished: input.isPublished,
      displayOrder: input.displayOrder,
      technologies: input.technologies,
      skills: input.skills,
      verifiedHighlights: input.verifiedHighlights,
      documentationSummary: input.documentationSummary || input.description,
      screenshots: cleanScreenshots,
      media: mediaList,
      githubUrl: input.githubUrl || null,
      liveUrl: input.liveUrl || null,
      documentationUrl: input.documentationUrl || null,
      caseStudyUrl: input.caseStudyUrl || null,
      relatedRoleIds: input.relatedRoleIds,
      visualTheme: KNOWN_THEMES.get(input.id) ?? input.visualTheme,
    };

    const idx = store.projects.findIndex((p) => p.id === lookupSlug);
    if (idx >= 0) {
      store.projects[idx] = dto;
    } else {
      store.projects.push(dto);
    }

    // Keep roles.assignedProjectIds aligned in dev store
    for (const role of store.roles) {
      const assigned = new Set(role.assignedProjectIds ?? []);
      assigned.delete(lookupSlug);
      if (input.relatedRoleIds.includes(role.id)) {
        assigned.add(dto.id);
      }
      role.assignedProjectIds = Array.from(assigned);
    }

    markDevCatalogMutated(env);
    persistDevCmsStore(env);
    await recordAdminActivity(env, {
      actorUsername,
      action: idx >= 0 ? "update_project" : "create_project",
      entityType: "project",
      entityId: dto.id,
      summary: `${idx >= 0 ? "Updated" : "Created"} project "${dto.title}".`,
    });
    return dto;
  }

  const { data: existingProj } = await supabase
    .from("projects")
    .select("id")
    .eq("slug", lookupSlug)
    .maybeSingle();

  const rowValues = {
    slug: input.id,
    number_label: String(Math.max(1, input.displayOrder || 1)).padStart(2, "0"),
    title: input.title,
    subtitle: input.subtitle || input.category,
    category_label: input.category,
    short_caption: input.shortDescription,
    summary: input.description,
    overview: input.documentationSummary || input.description,
    highlights: input.verifiedHighlights,
    tech_stack: input.technologies,
    skills: input.skills,
    thumbnail_storage_path: cleanScreenshots[0] ?? null,
    github_url: input.githubUrl || null,
    live_url: input.liveUrl || null,
    docs_url: input.documentationUrl || null,
    case_study_url: input.caseStudyUrl || null,
    is_featured: input.featured,
    is_published: input.isPublished,
    display_order: input.displayOrder,
  };

  let projectUuid: string;
  if (existingProj) {
    const { error: updErr } = await supabase
      .from("projects")
      .update(rowValues)
      .eq("id", existingProj.id);
    if (updErr) {
      throw new HttpError(400, `Could not update project: ${updErr.message}`);
    }
    projectUuid = existingProj.id;
  } else {
    const { data: insData, error: insErr } = await supabase
      .from("projects")
      .insert(rowValues)
      .select("id")
      .single();
    if (insErr || !insData) {
      throw new HttpError(400, `Could not create project: ${insErr?.message ?? "unknown"}`);
    }
    projectUuid = insData.id;
  }

  // Replace public project_media gallery
  const { error: delMediaErr } = await supabase
    .from("project_media")
    .delete()
    .eq("project_id", projectUuid);
  assertSupabaseWriteOk(delMediaErr, "clear project media");

  const mediaInserts = mediaList.map((m, idx) => ({
    project_id: projectUuid,
    media_type: m.mediaType === "presentation" ? "document" : m.mediaType,
    storage_bucket: "project-assets",
    storage_path: m.url,
    alt_text: `${input.title} preview ${idx + 1}`,
    caption: m.caption ?? `${input.title} visual`,
    display_order: idx + 1,
    is_public: true,
  }));
  if (mediaInserts.length > 0) {
    const { error: insMediaErr } = await supabase
      .from("project_media")
      .insert(mediaInserts);
    assertSupabaseWriteOk(insMediaErr, "save project media");
  }

  // Update role_projects relationships
  const { error: delRpErr } = await supabase
    .from("role_projects")
    .delete()
    .eq("project_id", projectUuid);
  assertSupabaseWriteOk(delRpErr, "clear project role assignments");

  if (input.relatedRoleIds.length > 0) {
    const { data: roleRows, error: roleLookupErr } = await supabase
      .from("roles")
      .select("id,slug")
      .in("slug", input.relatedRoleIds);
    assertSupabaseWriteOk(roleLookupErr, "lookup roles for project");
    const links = (roleRows ?? []).map((r, idx) => ({
      role_id: r.id,
      project_id: projectUuid,
      resource_kind: "project",
      display_order: idx + 1,
    }));
    if (links.length > 0) {
      const { error: insRpErr } = await supabase
        .from("role_projects")
        .insert(links);
      assertSupabaseWriteOk(insRpErr, "save project role assignments");
    }
  }

  await recordAdminActivity(env, {
    actorUsername,
    action: existingProj ? "update_project" : "create_project",
    entityType: "project",
    entityId: input.id,
    summary: `${existingProj ? "Updated" : "Created"} project "${input.title}".`,
  });

  const { projects } = await listAdminProjects(env);
  return projects.find((p) => p.id === input.id) ?? projects[0];
}

export async function deleteAdminProject(
  env: BackendEnv,
  slug: string,
  actorUsername: string,
): Promise<void> {
  const supabase = requireSupabaseAdminClient(env, "delete project");
  if (!supabase) {
    const store = getDevCmsStore(env);
    const idx = store.projects.findIndex((p) => p.id === slug);
    if (idx < 0) {
      throw new HttpError(404, `Project "${slug}" not found.`);
    }
    const [removed] = store.projects.splice(idx, 1);
    for (const r of store.roles) {
      if (r.assignedProjectIds) {
        r.assignedProjectIds = r.assignedProjectIds.filter((pid) => pid !== slug);
      }
    }
    markDevCatalogMutated(env);
    persistDevCmsStore(env);
    await recordAdminActivity(env, {
      actorUsername,
      action: "delete_project",
      entityType: "project",
      entityId: slug,
      summary: `Deleted project "${removed.title}".`,
    });
    return;
  }

  const { error, data } = await supabase
    .from("projects")
    .delete()
    .eq("slug", slug)
    .select("title")
    .maybeSingle();

  if (error || !data) {
    throw new HttpError(404, `Project "${slug}" could not be deleted or was not found.`);
  }

  await recordAdminActivity(env, {
    actorUsername,
    action: "delete_project",
    entityType: "project",
    entityId: slug,
    summary: `Deleted project "${data.title}".`,
  });
}

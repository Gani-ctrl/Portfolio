import type {
  ProjectDto,
  ProjectMediaItem,
  ProjectSlug,
  RoleSlug,
} from "@portfolio/shared-types";
import type { BackendEnv } from "../../config/env.js";
import { getSupabaseReadClient } from "../../database/supabaseAdmin.js";
import { resolvePublicAssetUrl } from "../../common/storageUrl.js";
import {
  getDevCmsStore,
  hasDevCatalogMutations,
} from "../../services/devCmsStore.js";

const VISUAL_THEME_MAP: Record<string, ProjectDto["visualTheme"]> = {
  unverse: "unverse",
  edgefnf: "edgefnf",
  smartinsight: "smartinsight",
  taskflow: "taskflow",
  "memory-hunt": "memory-hunt",
  "mern-job-portal": "job-portal",
};

export async function listProjects(env: BackendEnv): Promise<{
  projects: ProjectDto[];
  source: "supabase" | "fallback";
}> {
  const supabase = getSupabaseReadClient(env);
  if (!supabase || hasDevCatalogMutations(env)) {
    const store = getDevCmsStore(env);
    return {
      projects: [...store.projects]
        .filter((p) => p.isPublished !== false)
        .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)),
      source: "fallback",
    };
  }

  const { data, error } = await supabase
    .from("projects")
    .select(
      "slug,title,subtitle,category_label,short_caption,summary,overview,highlights,tech_stack,skills,thumbnail_storage_path,github_url,live_url,docs_url,case_study_url,is_featured,is_published,display_order,project_media(id,media_type,storage_bucket,storage_path,caption,display_order,is_public),role_projects(roles(slug,is_published))",
    )
    .eq("is_published", true)
    .order("display_order", { ascending: true });

  if (error || !data) {
    if (error) {
      console.error(
        `[portfolio-backend/projects] Supabase read failed: ${error.message}`,
      );
    }
    const store = getDevCmsStore(env);
    return {
      projects: store.projects.filter((p) => p.isPublished !== false),
      source: "fallback",
    };
  }

  const projects: ProjectDto[] = data.map((row) => {
    const slug = row.slug as ProjectSlug;
    const mediaRows = Array.isArray(row.project_media)
      ? row.project_media.filter((m) => m.is_public !== false)
      : [];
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
      const mediaType: ProjectMediaItem["mediaType"] =
        m.media_type === "screenshot" ||
        m.media_type === "diagram" ||
        m.media_type === "document" ||
        m.media_type === "case_study"
          ? m.media_type
          : "thumbnail";
      return [
        {
          id: m.id,
          url,
          caption: m.caption ?? null,
          mediaType,
          sortOrder: m.display_order ?? 0,
        },
      ];
    });

    const relatedRoleIds: RoleSlug[] = Array.isArray(row.role_projects)
      ? row.role_projects
          .map((rp) => {
            const r = Array.isArray(rp.roles) ? rp.roles[0] : rp.roles;
            return r?.is_published !== false ? (r?.slug as RoleSlug | undefined) : undefined;
          })
          .filter((s): s is RoleSlug => Boolean(s))
      : [];

    return {
      id: slug,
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
      visualTheme: VISUAL_THEME_MAP[slug] ?? "custom",
    };
  });

  return { projects, source: "supabase" };
}

export async function getProjectBySlug(
  env: BackendEnv,
  slug: string,
): Promise<ProjectDto | null> {
  const { projects } = await listProjects(env);
  return projects.find((project) => project.id === slug) ?? null;
}

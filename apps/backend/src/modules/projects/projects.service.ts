import type { ProjectDto, ProjectSlug } from "@portfolio/shared-types";
import type { BackendEnv } from "../../config/env.js";
import { getSupabaseAdminClient } from "../../database/supabaseAdmin.js";
import { FALLBACK_PROJECTS } from "../../data/fallbackCatalog.js";
import { resolvePublicAssetUrl } from "../../common/storageUrl.js";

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
  const supabase = getSupabaseAdminClient(env);
  if (!supabase) {
    return { projects: FALLBACK_PROJECTS, source: "fallback" };
  }

  const { data, error } = await supabase
    .from("projects")
    .select(
      "slug,title,subtitle,category_label,short_caption,summary,overview,highlights,tech_stack,github_url,live_url,docs_url,is_featured,display_order,project_media(id,media_type,storage_bucket,storage_path,caption,display_order,is_public)",
    )
    .eq("is_published", true)
    .order("display_order", { ascending: true });

  if (error || !data || data.length === 0) {
    return { projects: FALLBACK_PROJECTS, source: "fallback" };
  }

  const projects: ProjectDto[] = data.map((row) => {
    const slug = row.slug as ProjectSlug;
    const fallbackMatch = FALLBACK_PROJECTS.find((p) => p.id === slug);
    const mediaRows = Array.isArray(row.project_media)
      ? row.project_media.filter((m) => m.is_public !== false)
      : [];
    const sortedMedia = [...mediaRows].sort(
      (a, b) => (a.display_order ?? 0) - (b.display_order ?? 0),
    );
    const screenshots = sortedMedia
      .map((m) =>
        resolvePublicAssetUrl(
          env.supabaseUrl,
          m.storage_bucket || "project-assets",
          m.storage_path,
        ),
      )
      .filter((u): u is string => Boolean(u));

    return {
      id: slug,
      title: row.title,
      shortTitle: fallbackMatch?.shortTitle ?? row.title,
      category: row.category_label,
      shortDescription: row.short_caption,
      description: row.summary,
      featured: Boolean(row.is_featured),
      technologies: Array.isArray(row.tech_stack) ? (row.tech_stack as string[]) : [],
      verifiedHighlights: Array.isArray(row.highlights) ? (row.highlights as string[]) : [],
      documentationSummary: row.overview,
      screenshots,
      media: sortedMedia.flatMap((m) => {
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
            mediaType:
              m.media_type === "screenshot"
                ? ("screenshot" as const)
                : ("thumbnail" as const),
            sortOrder: m.display_order ?? 0,
          },
        ];
      }),
      githubUrl: row.github_url ?? null,
      liveUrl: row.live_url ?? null,
      documentationUrl: row.docs_url ?? null,
      visualTheme: VISUAL_THEME_MAP[slug] ?? "smartinsight",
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

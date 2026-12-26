import type {
  RoleSlug,
  TechCategoryDto,
  TechCategorySlug,
} from "@portfolio/shared-types";
import type { BackendEnv } from "../../config/env.js";
import { getSupabaseReadClient } from "../../database/supabaseAdmin.js";
import { resolvePublicAssetUrl } from "../../common/storageUrl.js";
import {
  getDevCmsStore,
  hasDevCatalogMutations,
} from "../../services/devCmsStore.js";

const ICON_MAP: Record<string, TechCategoryDto["icon"]> = {
  layout: "monitor",
  server: "layers",
  database: "database",
  brain: "brain",
  cloud: "cloud",
  "pen-tool": "pen",
};

export async function listTechCategories(env: BackendEnv): Promise<{
  categories: TechCategoryDto[];
  source: "supabase" | "fallback";
}> {
  const supabase = getSupabaseReadClient(env);
  if (!supabase || hasDevCatalogMutations(env)) {
    const store = getDevCmsStore(env);
    return {
      categories: store.techCategories.map((cat) => ({
        ...cat,
        items: [...cat.items]
          .filter((item) => item.isPublished !== false)
          .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)),
      })),
      source: "fallback",
    };
  }

  const { data, error } = await supabase
    .from("technology_categories")
    .select(
      "slug,title,description,icon_key,accent_tone,display_order,technologies(slug,name,icon_key,brand_color,docs_url,logo_storage_bucket,logo_storage_path,display_order,is_published,technology_roles(roles(slug,is_published)))",
    )
    .eq("is_published", true)
    .order("display_order", { ascending: true });

  if (error || !data) {
    if (error) {
      console.error(
        `[portfolio-backend/technologies] Supabase read failed: ${error.message}`,
      );
    }
    const store = getDevCmsStore(env);
    return { categories: store.techCategories, source: "fallback" };
  }

  const categories: TechCategoryDto[] = data.map((row) => {
    const slug = row.slug as TechCategorySlug;
    const rawItems = Array.isArray(row.technologies) ? row.technologies : [];
    const sortedItems = [...rawItems]
      .filter((item) => item.is_published !== false)
      .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0));
    const accent: TechCategoryDto["accent"] =
      row.accent_tone === "cyan" || row.accent_tone === "blue" ? row.accent_tone : "gold";

    return {
      id: slug,
      label: row.title,
      description: row.description,
      accent,
      desktopTileCols: slug === "design" ? 5 : 4,
      icon: ICON_MAP[row.icon_key] ?? "monitor",
      items: sortedItems.map((item) => {
        const relatedRoleIds: RoleSlug[] = Array.isArray(item.technology_roles)
          ? item.technology_roles
              .map((tr) => {
                const r = Array.isArray(tr.roles) ? tr.roles[0] : tr.roles;
                return r?.is_published !== false ? (r?.slug as RoleSlug | undefined) : undefined;
              })
              .filter((s): s is RoleSlug => Boolean(s))
          : [];

        return {
          id: item.slug,
          categoryId: slug,
          name: item.name,
          iconKey: item.icon_key,
          logoUrl: resolvePublicAssetUrl(
            env.supabaseUrl,
            item.logo_storage_bucket || "portfolio-assets",
            item.logo_storage_path,
          ),
          brandColor: item.brand_color ?? null,
          docsUrl: item.docs_url ?? null,
          displayOrder: item.display_order ?? 0,
          isPublished: item.is_published !== false,
          relatedRoleIds,
        };
      }),
    };
  });

  return { categories, source: "supabase" };
}

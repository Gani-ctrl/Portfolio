import type { TechCategoryDto, TechCategorySlug } from "@portfolio/shared-types";
import type { BackendEnv } from "../../config/env.js";
import { getSupabaseAdminClient } from "../../database/supabaseAdmin.js";
import { FALLBACK_TECH_CATEGORIES } from "../../data/fallbackCatalog.js";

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
  const supabase = getSupabaseAdminClient(env);
  if (!supabase) {
    return { categories: FALLBACK_TECH_CATEGORIES, source: "fallback" };
  }

  const { data, error } = await supabase
    .from("technology_categories")
    .select(
      "slug,title,description,icon_key,accent_tone,display_order,technologies(slug,name,icon_key,display_order)",
    )
    .eq("is_published", true)
    .order("display_order", { ascending: true });

  if (error || !data || data.length === 0) {
    return { categories: FALLBACK_TECH_CATEGORIES, source: "fallback" };
  }

  const categories: TechCategoryDto[] = data.map((row) => {
    const slug = row.slug as TechCategorySlug;
    const rawItems = Array.isArray(row.technologies) ? row.technologies : [];
    const sortedItems = [...rawItems].sort(
      (a, b) => (a.display_order ?? 0) - (b.display_order ?? 0),
    );
    const accent: TechCategoryDto["accent"] =
      row.accent_tone === "cyan" || row.accent_tone === "blue" ? row.accent_tone : "gold";

    return {
      id: slug,
      label: row.title,
      description: row.description,
      accent,
      desktopTileCols: slug === "design" ? 5 : 4,
      icon: ICON_MAP[row.icon_key] ?? "monitor",
      items: sortedItems.map((item) => ({
        id: item.slug,
        name: item.name,
        iconKey: item.icon_key,
      })),
    };
  });

  return { categories, source: "supabase" };
}

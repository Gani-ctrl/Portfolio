import type {
  RoleSlug,
  TechCategoryDto,
  TechCategorySlug,
  TechItemDto,
} from "@portfolio/shared-types";
import { technologyUpsertSchema } from "@portfolio/validation";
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

const ICON_MAP: Record<string, TechCategoryDto["icon"]> = {
  layout: "monitor",
  server: "layers",
  database: "database",
  brain: "brain",
  cloud: "cloud",
  "pen-tool": "pen",
};

export async function listAdminTechCategories(env: BackendEnv): Promise<{
  categories: TechCategoryDto[];
  source: "supabase" | "fallback";
}> {
  const supabase = requireSupabaseAdminClient(env, "list technologies");
  if (!supabase) {
    const store = getDevCmsStore(env);
    return {
      categories: store.techCategories.map((cat) => ({
        ...cat,
        items: [...cat.items].sort(
          (a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0),
        ),
      })),
      source: "fallback",
    };
  }

  const { data, error } = await supabase
    .from("technology_categories")
    .select(
      "slug,title,description,icon_key,accent_tone,display_order,technologies(slug,name,icon_key,brand_color,docs_url,logo_storage_bucket,logo_storage_path,display_order,is_published,technology_roles(roles(slug)))",
    )
    .order("display_order", { ascending: true });

  if (error || !data) {
    throw new HttpError(502, "Failed to load technologies from Supabase.");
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
        relatedRoleIds: Array.isArray(item.technology_roles)
          ? item.technology_roles
              .map((tr) => {
                const r = Array.isArray(tr.roles) ? tr.roles[0] : tr.roles;
                return r?.slug as RoleSlug | undefined;
              })
              .filter((s): s is RoleSlug => Boolean(s))
          : [],
      })),
    };
  });

  return { categories, source: "supabase" };
}

function syncDevRoleToolArrays(env: BackendEnv): void {
  const store = getDevCmsStore(env);
  const allItems = store.techCategories.flatMap((c) => c.items);
  for (const role of store.roles) {
    const items = allItems
      .filter((t) => t.isPublished !== false && t.relatedRoleIds?.includes(role.id))
      .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0))
      .map((t) => ({
        name: t.name,
        iconKey: t.iconKey,
        ...(t.logoUrl ? { logoUrl: t.logoUrl } : {}),
      }));
    role.tools = items.map((i) => i.name);
    role.toolCategories =
      items.length > 0 ? [{ category: "Stack & Tools", items }] : [];
    role.assignedTechnologyIds = allItems
      .filter((t) => t.relatedRoleIds?.includes(role.id))
      .map((t) => t.id);
  }
}

export async function upsertAdminTechnology(
  env: BackendEnv,
  payload: unknown,
  actorUsername: string,
  targetSlug?: string,
): Promise<TechItemDto> {
  const raw =
    payload && typeof payload === "object"
      ? { ...(payload as Record<string, unknown>) }
      : {};
  if (targetSlug && !raw.id) {
    raw.id = targetSlug;
  }
  const parsed = technologyUpsertSchema.safeParse(raw);
  if (!parsed.success) {
    throw new HttpError(
      400,
      parsed.error.issues[0]?.message ?? "Invalid technology payload.",
    );
  }
  const input = parsed.data;
  const lookupSlug = targetSlug ?? input.id;

  const supabase = requireSupabaseAdminClient(env, "save technology");
  if (!supabase) {
    const store = getDevCmsStore(env);
    let wasUpdate = false;
    for (const cat of store.techCategories) {
      const idx = cat.items.findIndex((i) => i.id === lookupSlug);
      if (idx >= 0) {
        cat.items.splice(idx, 1);
        wasUpdate = true;
      }
    }

    const destCat = store.techCategories.find((c) => c.id === input.categoryId);
    if (!destCat) {
      throw new HttpError(400, `Category "${input.categoryId}" not found.`);
    }

    const dto: TechItemDto = {
      id: input.id,
      categoryId: input.categoryId,
      name: input.name,
      iconKey: input.iconKey,
      logoUrl: input.logoUrl || null,
      brandColor: input.brandColor || null,
      docsUrl: input.docsUrl || null,
      displayOrder: input.displayOrder,
      isPublished: input.isPublished,
      relatedRoleIds: input.relatedRoleIds,
    };

    destCat.items.push(dto);
    destCat.items.sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
    syncDevRoleToolArrays(env);
    markDevCatalogMutated(env);
    persistDevCmsStore(env);

    await recordAdminActivity(env, {
      actorUsername,
      action: wasUpdate ? "update_technology" : "create_technology",
      entityType: "technology",
      entityId: dto.id,
      summary: `${wasUpdate ? "Updated" : "Added"} technology "${dto.name}" (${destCat.label}).`,
    });

    return dto;
  }

  const { data: catRow } = await supabase
    .from("technology_categories")
    .select("id")
    .eq("slug", input.categoryId)
    .maybeSingle();

  if (!catRow) {
    throw new HttpError(400, `Category "${input.categoryId}" does not exist.`);
  }

  const { data: existingTech } = await supabase
    .from("technologies")
    .select("id")
    .eq("slug", lookupSlug)
    .maybeSingle();

  const rowValues = {
    category_id: catRow.id,
    slug: input.id,
    name: input.name,
    icon_key: input.iconKey,
    logo_storage_bucket: "portfolio-assets",
    logo_storage_path: input.logoUrl || null,
    brand_color: input.brandColor || null,
    docs_url: input.docsUrl || null,
    display_order: input.displayOrder,
    is_published: input.isPublished,
  };

  let techUuid: string;
  if (existingTech) {
    const { error: updErr } = await supabase
      .from("technologies")
      .update(rowValues)
      .eq("id", existingTech.id);
    if (updErr) {
      throw new HttpError(400, `Could not update technology: ${updErr.message}`);
    }
    techUuid = existingTech.id;
  } else {
    const { data: insData, error: insErr } = await supabase
      .from("technologies")
      .insert(rowValues)
      .select("id")
      .single();
    if (insErr || !insData) {
      throw new HttpError(400, `Could not create technology: ${insErr?.message ?? "unknown"}`);
    }
    techUuid = insData.id;
  }

  const { error: delTrErr } = await supabase
    .from("technology_roles")
    .delete()
    .eq("technology_id", techUuid);
  assertSupabaseWriteOk(delTrErr, "clear technology role links");
  if (input.relatedRoleIds.length > 0) {
    const { data: roleRows, error: roleLookupErr } = await supabase
      .from("roles")
      .select("id,slug")
      .in("slug", input.relatedRoleIds);
    assertSupabaseWriteOk(roleLookupErr, "lookup roles for technology");
    const links = (roleRows ?? []).map((r, idx) => ({
      role_id: r.id,
      technology_id: techUuid,
      display_order: idx + 1,
    }));
    if (links.length > 0) {
      const { error: insTrErr } = await supabase
        .from("technology_roles")
        .insert(links);
      assertSupabaseWriteOk(insTrErr, "save technology role links");
    }
  }

  await recordAdminActivity(env, {
    actorUsername,
    action: existingTech ? "update_technology" : "create_technology",
    entityType: "technology",
    entityId: input.id,
    summary: `${existingTech ? "Updated" : "Added"} technology "${input.name}".`,
  });

  const { categories } = await listAdminTechCategories(env);
  const saved = categories.flatMap((c) => c.items).find((i) => i.id === input.id);
  if (!saved) {
    throw new HttpError(500, "Technology saved but could not be reloaded.");
  }
  return saved;
}

export async function deleteAdminTechnology(
  env: BackendEnv,
  slug: string,
  actorUsername: string,
): Promise<void> {
  const supabase = requireSupabaseAdminClient(env, "delete technology");
  if (!supabase) {
    const store = getDevCmsStore(env);
    let removedName = "";
    for (const cat of store.techCategories) {
      const idx = cat.items.findIndex((i) => i.id === slug);
      if (idx >= 0) {
        removedName = cat.items[idx].name;
        cat.items.splice(idx, 1);
      }
    }
    if (!removedName) {
      throw new HttpError(404, `Technology "${slug}" not found.`);
    }
    syncDevRoleToolArrays(env);
    markDevCatalogMutated(env);
    persistDevCmsStore(env);
    await recordAdminActivity(env, {
      actorUsername,
      action: "delete_technology",
      entityType: "technology",
      entityId: slug,
      summary: `Deleted technology "${removedName}".`,
    });
    return;
  }

  const { error, data } = await supabase
    .from("technologies")
    .delete()
    .eq("slug", slug)
    .select("name")
    .maybeSingle();

  if (error || !data) {
    throw new HttpError(404, `Technology "${slug}" could not be deleted or was not found.`);
  }

  await recordAdminActivity(env, {
    actorUsername,
    action: "delete_technology",
    entityType: "technology",
    entityId: slug,
    summary: `Deleted technology "${data.name}".`,
  });
}

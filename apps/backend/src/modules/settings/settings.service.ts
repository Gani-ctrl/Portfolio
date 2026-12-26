import type {
  ProfileSettingsDto,
  PublicVisibilitySettings,
  SiteSettingsDto,
  SocialLinkDto,
} from "@portfolio/shared-types";
import { siteSettingsUpdateSchema } from "@portfolio/validation";
import type { BackendEnv } from "../../config/env.js";
import {
  assertSupabaseWriteOk,
  getSupabaseReadClient,
  requireSupabaseAdminClient,
} from "../../database/supabaseAdmin.js";
import { resolvePublicAssetUrl } from "../../common/storageUrl.js";
import { HttpError } from "../../middleware/errorHandler.js";
import { recordAdminActivity } from "../../services/activityLog.service.js";
import {
  getDevCmsStore,
  hasDevCatalogMutations,
  markDevCatalogMutated,
  persistDevCmsStore,
} from "../../services/devCmsStore.js";
import { getPortfolioProfile } from "../profile/profile.service.js";

const DEFAULT_PUBLIC_SECTIONS: PublicVisibilitySettings = {
  roles: true,
  techStack: true,
  projects: true,
  certificates: true,
  contact: true,
  resume: true,
};

export interface SettingsPayload {
  settings: SiteSettingsDto;
  socialLinks: SocialLinkDto[];
  profile: ProfileSettingsDto;
  source: "supabase" | "fallback";
}

function normalizeSections(raw: unknown): PublicVisibilitySettings {
  if (!raw || typeof raw !== "object") {
    return DEFAULT_PUBLIC_SECTIONS;
  }
  const obj = raw as Record<string, unknown>;
  return {
    roles: obj.roles !== false,
    techStack: obj.techStack !== false,
    projects: obj.projects !== false,
    certificates: obj.certificates !== false,
    contact: obj.contact !== false,
    resume: obj.resume !== false,
  };
}

export async function getPortfolioSettings(
  env: BackendEnv,
  includeUnpublishedLinks = false,
): Promise<SettingsPayload> {
  const supabase = getSupabaseReadClient(env);
  if (!supabase || hasDevCatalogMutations(env)) {
    const store = getDevCmsStore(env);
    return {
      settings: store.settings,
      socialLinks: includeUnpublishedLinks
        ? store.socialLinks
        : store.socialLinks.filter((l) => l.isPublished !== false),
      profile: store.profile,
      source: "fallback",
    };
  }

  let linksQuery = supabase
    .from("social_links")
    .select("platform,label,handle,url,display_order,is_published")
    .in("platform", ["instagram", "linkedin", "github", "discord", "x", "behance"])
    .order("display_order", { ascending: true });

  if (!includeUnpublishedLinks) {
    linksQuery = linksQuery.eq("is_published", true);
  }

  const [settingsRes, linksRes, profileRes] = await Promise.all([
    supabase
      .from("site_settings")
      .select(
        "owner_name,headline,tagline,contact_email,portrait_storage_path,resume_storage_path,resume_file_name,resume_uploaded_at,default_theme,seo_title,seo_description,og_image_bucket,og_image_path,public_sections",
      )
      .eq("setting_key", "default")
      .maybeSingle(),
    linksQuery,
    getPortfolioProfile(env),
  ]);

  if (settingsRes.error || !settingsRes.data) {
    if (settingsRes.error) {
      console.error(
        `[portfolio-backend/settings] Supabase read failed: ${settingsRes.error.message}`,
      );
    }
    const store = getDevCmsStore(env);
    return {
      settings: store.settings,
      socialLinks: store.socialLinks,
      profile: store.profile,
      source: "fallback",
    };
  }

  const row = settingsRes.data;
  const storeFallback = getDevCmsStore(env);
  const settings: SiteSettingsDto = {
    siteTitle: row.headline ? `${row.headline} — Portfolio` : `${row.owner_name} — Portfolio`,
    ownerName: row.owner_name,
    tagline: row.tagline ?? "",
    email: row.contact_email,
    resumeUrl:
      resolvePublicAssetUrl(env.supabaseUrl, "resume-assets", row.resume_storage_path) ??
      storeFallback.settings.resumeUrl,
    resumeFileName: row.resume_file_name ?? "Dasari_Tirumala_Ganesh_Resume.pdf",
    resumeUploadedAt: row.resume_uploaded_at ?? null,
    portraitUrl: resolvePublicAssetUrl(
      env.supabaseUrl,
      "profile-assets",
      row.portrait_storage_path,
    ),
    defaultTheme: row.default_theme === "light" ? "light" : "dark",
    seoTitle:
      row.seo_title ??
      `${row.owner_name} — Developer | Designer | Technology Enthusiast`,
    seoDescription:
      row.seo_description ??
      storeFallback.settings.seoDescription,
    ogImageUrl: resolvePublicAssetUrl(
      env.supabaseUrl,
      row.og_image_bucket || "portfolio-assets",
      row.og_image_path,
    ),
    publicSections: normalizeSections(row.public_sections),
  };

  const socialLinks: SocialLinkDto[] =
    !linksRes.error && linksRes.data && linksRes.data.length > 0
      ? linksRes.data.map((link) => ({
          id: link.platform as SocialLinkDto["id"],
          label: link.label,
          subtitle: link.handle ?? link.label,
          handle: link.handle ?? null,
          url: link.url ?? null,
          placeholderHint: `Configure ${link.label} URL`,
          isPublished: link.is_published !== false,
        }))
      : storeFallback.socialLinks;

  return {
    settings,
    socialLinks,
    profile: profileRes.profile,
    source: "supabase",
  };
}

export async function updateAdminSiteSettings(
  env: BackendEnv,
  payload: unknown,
  actorUsername: string,
): Promise<SettingsPayload> {
  const parsed = siteSettingsUpdateSchema.safeParse(payload);
  if (!parsed.success) {
    throw new HttpError(
      400,
      parsed.error.issues[0]?.message ?? "Invalid site settings payload.",
    );
  }
  const input = parsed.data;

  const supabase = requireSupabaseAdminClient(env, "update site settings");
  if (!supabase) {
    const store = getDevCmsStore(env);
    store.settings = {
      ...store.settings,
      siteTitle: input.siteTitle,
      ownerName: input.ownerName,
      tagline: input.tagline ?? store.settings.tagline,
      email: input.email,
      seoTitle: input.seoTitle,
      seoDescription: input.seoDescription,
      ogImageUrl: input.ogImageUrl ?? null,
      defaultTheme: input.defaultTheme,
      publicSections: input.publicSections,
    };

    store.socialLinks = input.socialLinks.map((link) => ({
      id: link.id,
      label: link.label,
      subtitle: link.subtitle || link.handle || link.label,
      handle: link.handle ?? null,
      url: link.url || null,
      placeholderHint: `Configure ${link.label} URL`,
      isPublished: link.isPublished,
    }));

    store.profile.fullName = input.ownerName;
    if (input.tagline) {
      store.profile.shortIntro = input.tagline;
    }

    markDevCatalogMutated(env);
    persistDevCmsStore(env);
    await recordAdminActivity(env, {
      actorUsername,
      action: "update_settings",
      entityType: "settings",
      entityId: "default",
      summary: "Updated site settings, SEO metadata, social links, and visibility.",
    });

    return getPortfolioSettings(env, true);
  }

  const { error: settingsErr } = await supabase
    .from("site_settings")
    .update({
      owner_name: input.ownerName,
      headline: input.siteTitle.replace(/\s+—\s+Portfolio$/i, "").trim() || input.ownerName,
      ...(input.tagline ? { tagline: input.tagline } : {}),
      contact_email: input.email,
      seo_title: input.seoTitle,
      seo_description: input.seoDescription,
      og_image_bucket: "portfolio-assets",
      og_image_path: input.ogImageUrl || null,
      default_theme: input.defaultTheme,
      public_sections: input.publicSections,
    })
    .eq("setting_key", "default");

  if (settingsErr) {
    throw new HttpError(400, `Could not update settings: ${settingsErr.message}`);
  }

  for (let idx = 0; idx < input.socialLinks.length; idx += 1) {
    const link = input.socialLinks[idx];
    const { error: socialErr } = await supabase.from("social_links").upsert(
      {
        platform: link.id,
        label: link.label,
        handle: link.handle || link.subtitle || link.label,
        url: link.url || null,
        display_order: idx + 1,
        is_published: link.isPublished,
      },
      { onConflict: "platform" },
    );
    assertSupabaseWriteOk(socialErr, `save social link "${link.id}"`);
  }

  await recordAdminActivity(env, {
    actorUsername,
    action: "update_settings",
    entityType: "settings",
    entityId: "default",
    summary: "Updated site settings, SEO metadata, social links, and visibility.",
  });

  return getPortfolioSettings(env, true);
}

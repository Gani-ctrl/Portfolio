import type { SiteSettingsDto, SocialLinkDto } from "@portfolio/shared-types";
import type { BackendEnv } from "../../config/env.js";
import { getSupabaseAdminClient } from "../../database/supabaseAdmin.js";
import {
  FALLBACK_SITE_SETTINGS,
  FALLBACK_SOCIAL_LINKS,
} from "../../data/fallbackCatalog.js";
import { resolvePublicAssetUrl } from "../../common/storageUrl.js";

export interface SettingsPayload {
  settings: SiteSettingsDto;
  socialLinks: SocialLinkDto[];
  source: "supabase" | "fallback";
}

export async function getPortfolioSettings(env: BackendEnv): Promise<SettingsPayload> {
  const supabase = getSupabaseAdminClient(env);
  if (!supabase) {
    return {
      settings: FALLBACK_SITE_SETTINGS,
      socialLinks: FALLBACK_SOCIAL_LINKS,
      source: "fallback",
    };
  }

  const [settingsRes, linksRes] = await Promise.all([
    supabase
      .from("site_settings")
      .select("owner_name,contact_email,portrait_storage_path,resume_storage_path,default_theme")
      .eq("setting_key", "default")
      .maybeSingle(),
    supabase
      .from("social_links")
      .select("platform,label,handle,url,display_order")
      .eq("is_published", true)
      .in("platform", ["instagram", "linkedin", "github"])
      .order("display_order", { ascending: true }),
  ]);

  if (settingsRes.error || !settingsRes.data) {
    return {
      settings: FALLBACK_SITE_SETTINGS,
      socialLinks: FALLBACK_SOCIAL_LINKS,
      source: "fallback",
    };
  }

  const row = settingsRes.data;
  const settings: SiteSettingsDto = {
    siteTitle: `${row.owner_name} — Portfolio`,
    ownerName: row.owner_name,
    email: row.contact_email,
    resumeUrl:
      resolvePublicAssetUrl(env.supabaseUrl, "resume-assets", row.resume_storage_path) ??
      FALLBACK_SITE_SETTINGS.resumeUrl,
    portraitUrl: resolvePublicAssetUrl(
      env.supabaseUrl,
      "profile-assets",
      row.portrait_storage_path,
    ),
    defaultTheme: row.default_theme === "light" ? "light" : "dark",
  };

  const socialLinks: SocialLinkDto[] =
    !linksRes.error && linksRes.data && linksRes.data.length > 0
      ? linksRes.data.map((link) => ({
          id: link.platform as SocialLinkDto["id"],
          label: link.label,
          subtitle: link.handle ?? link.label,
          handle: link.handle ?? null,
          url: link.url ?? null,
          placeholderHint: `Configure ${link.label} URL in social_links`,
        }))
      : FALLBACK_SOCIAL_LINKS;

  return {
    settings,
    socialLinks,
    source: "supabase",
  };
}

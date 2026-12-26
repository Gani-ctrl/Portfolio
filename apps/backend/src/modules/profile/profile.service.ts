import type { ProfileSettingsDto } from "@portfolio/shared-types";
import { profileUpdateSchema } from "@portfolio/validation";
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

export async function getPortfolioProfile(env: BackendEnv): Promise<{
  profile: ProfileSettingsDto;
  source: "supabase" | "fallback";
}> {
  const supabase = getSupabaseReadClient(env);
  if (!supabase || hasDevCatalogMutations(env)) {
    return {
      profile: getDevCmsStore(env).profile,
      source: "fallback",
    };
  }

  const { data, error } = await supabase
    .from("profile_settings")
    .select(
      "full_name,headline_titles,short_intro,hero_description,photo_storage_bucket,photo_storage_path,degree,college,university_status,cgpa,location_label,interests,updated_at",
    )
    .eq("setting_key", "default")
    .maybeSingle();

  if (error || !data) {
    if (error) {
      console.error(
        `[portfolio-backend/profile] Supabase read failed: ${error.message}`,
      );
    }
    return {
      profile: getDevCmsStore(env).profile,
      source: "fallback",
    };
  }

  const fallback = getDevCmsStore(env).profile;
  return {
    profile: {
      fullName: data.full_name,
      headlineTitles: Array.isArray(data.headline_titles)
        ? (data.headline_titles as string[])
        : fallback.headlineTitles,
      shortIntro: data.short_intro,
      heroDescription: data.hero_description,
      portraitUrl: resolvePublicAssetUrl(
        env.supabaseUrl,
        data.photo_storage_bucket || "profile-assets",
        data.photo_storage_path,
      ),
      degree: data.degree,
      college: data.college,
      universityStatus: data.university_status,
      cgpa: data.cgpa,
      locationLabel: data.location_label ?? fallback.locationLabel,
      interests: Array.isArray(data.interests)
        ? (data.interests as string[])
        : fallback.interests,
      updatedAt: data.updated_at ?? null,
    },
    source: "supabase",
  };
}

export async function updatePortfolioProfile(
  env: BackendEnv,
  payload: unknown,
  actorUsername: string,
): Promise<ProfileSettingsDto> {
  const parsed = profileUpdateSchema.safeParse(payload);
  if (!parsed.success) {
    throw new HttpError(
      400,
      parsed.error.issues[0]?.message ?? "Invalid profile data.",
    );
  }
  const input = parsed.data;
  const nowIso = new Date().toISOString();

  const supabase = requireSupabaseAdminClient(env, "update profile");
  if (!supabase) {
    const store = getDevCmsStore(env);
    store.profile = {
      fullName: input.fullName,
      headlineTitles: input.headlineTitles,
      shortIntro: input.shortIntro,
      heroDescription: input.heroDescription,
      portraitUrl: input.portraitUrl ?? store.profile.portraitUrl,
      degree: input.degree,
      college: input.college,
      universityStatus: input.universityStatus,
      cgpa: input.cgpa,
      locationLabel: input.locationLabel,
      interests: input.interests,
      updatedAt: nowIso,
    };

    // Keep site_settings synchronized so public Hero reflects edits live
    store.settings.ownerName = input.fullName;
    store.settings.tagline = input.shortIntro;
    store.settings.portraitUrl = store.profile.portraitUrl;

    markDevCatalogMutated(env);
    persistDevCmsStore(env);
    await recordAdminActivity(env, {
      actorUsername,
      action: "update_profile",
      entityType: "profile",
      entityId: "default",
      summary: `Updated owner profile ("${input.fullName}").`,
    });
    return store.profile;
  }

  const { data: existingProfile } = await supabase
    .from("profile_settings")
    .select("photo_storage_path")
    .eq("setting_key", "default")
    .maybeSingle();

  const nextPortrait =
    input.portraitUrl !== undefined
      ? input.portraitUrl || null
      : (existingProfile?.photo_storage_path ?? null);

  const { error: profErr } = await supabase
    .from("profile_settings")
    .upsert(
      {
        setting_key: "default",
        full_name: input.fullName,
        headline_titles: input.headlineTitles,
        short_intro: input.shortIntro,
        hero_description: input.heroDescription,
        photo_storage_bucket: "profile-assets",
        photo_storage_path: nextPortrait,
        degree: input.degree,
        college: input.college,
        university_status: input.universityStatus,
        cgpa: input.cgpa,
        location_label: input.locationLabel,
        interests: input.interests,
      },
      { onConflict: "setting_key" },
    );

  if (profErr) {
    throw new HttpError(400, `Failed to update profile: ${profErr.message}`);
  }

  const { error: siteSyncErr } = await supabase
    .from("site_settings")
    .update({
      owner_name: input.fullName,
      headline: input.fullName,
      tagline: input.shortIntro,
      intro_copy: input.heroDescription,
      location_label: input.locationLabel,
      portrait_storage_path: nextPortrait,
    })
    .eq("setting_key", "default");
  assertSupabaseWriteOk(siteSyncErr, "sync profile to site settings");

  await recordAdminActivity(env, {
    actorUsername,
    action: "update_profile",
    entityType: "profile",
    entityId: "default",
    summary: `Updated owner profile ("${input.fullName}").`,
  });

  const { profile } = await getPortfolioProfile(env);
  return profile;
}

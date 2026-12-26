import type { AdminResumeDto } from "@portfolio/shared-types";
import { resumeUpdateSchema } from "@portfolio/validation";
import type { BackendEnv } from "../../config/env.js";
import {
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

export async function getActiveResume(env: BackendEnv): Promise<AdminResumeDto> {
  const supabase = getSupabaseReadClient(env);
  if (!supabase || hasDevCatalogMutations(env)) {
    const store = getDevCmsStore(env);
    return {
      resumeUrl: store.settings.resumeUrl,
      fileName:
        store.settings.resumeFileName ?? "Dasari_Tirumala_Ganesh_Resume.pdf",
      uploadedAt: store.settings.resumeUploadedAt ?? null,
      source: store.settings.resumeUploadedAt ? "local" : "fallback",
    };
  }

  const { data, error } = await supabase
    .from("site_settings")
    .select("resume_storage_path,resume_file_name,resume_uploaded_at")
    .eq("setting_key", "default")
    .maybeSingle();

  if (error || !data) {
    if (error) {
      console.error(
        `[portfolio-backend/resume] Supabase read failed: ${error.message}`,
      );
    }
    const store = getDevCmsStore(env);
    return {
      resumeUrl: store.settings.resumeUrl,
      fileName:
        store.settings.resumeFileName ?? "Dasari_Tirumala_Ganesh_Resume.pdf",
      uploadedAt: store.settings.resumeUploadedAt ?? null,
      source: "fallback",
    };
  }

  return {
    resumeUrl:
      resolvePublicAssetUrl(
        env.supabaseUrl,
        "resume-assets",
        data.resume_storage_path,
      ) ?? "/assets/Dasari_Tirumala_Ganesh_Resume.pdf",
    fileName: data.resume_file_name ?? "Dasari_Tirumala_Ganesh_Resume.pdf",
    uploadedAt: data.resume_uploaded_at ?? null,
    source: "supabase",
  };
}

export async function setActiveResume(
  env: BackendEnv,
  payload: unknown,
  actorUsername: string,
): Promise<AdminResumeDto> {
  const parsed = resumeUpdateSchema.safeParse(payload);
  if (!parsed.success) {
    throw new HttpError(
      400,
      parsed.error.issues[0]?.message ?? "Invalid resume payload.",
    );
  }
  const { resumeUrl, fileName } = parsed.data;
  const nowIso = new Date().toISOString();

  const supabase = requireSupabaseAdminClient(env, "activate resume");
  if (!supabase) {
    const store = getDevCmsStore(env);
    store.settings.resumeUrl = resumeUrl;
    store.settings.resumeFileName = fileName;
    store.settings.resumeUploadedAt = nowIso;
    markDevCatalogMutated(env);
    persistDevCmsStore(env);

    await recordAdminActivity(env, {
      actorUsername,
      action: "update_resume",
      entityType: "resume",
      entityId: "default",
      summary: `Activated resume PDF "${fileName}".`,
    });

    return {
      resumeUrl,
      fileName,
      uploadedAt: nowIso,
      source: "local",
    };
  }

  const { error } = await supabase
    .from("site_settings")
    .update({
      resume_storage_path: resumeUrl,
      resume_file_name: fileName,
      resume_uploaded_at: nowIso,
    })
    .eq("setting_key", "default");

  if (error) {
    throw new HttpError(400, `Failed to activate resume: ${error.message}`);
  }

  await recordAdminActivity(env, {
    actorUsername,
    action: "update_resume",
    entityType: "resume",
    entityId: "default",
    summary: `Activated resume PDF "${fileName}".`,
  });

  return getActiveResume(env);
}

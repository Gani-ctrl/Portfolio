import { storageUploadRequestSchema } from "@portfolio/validation";
import type { BackendEnv } from "../../config/env.js";
import { getSupabaseAdminClient } from "../../database/supabaseAdmin.js";
import { HttpError } from "../../middleware/errorHandler.js";

export async function createSignedPortfolioUploadUrl(
  env: BackendEnv,
  payload: unknown,
): Promise<{
  bucket: string;
  objectPath: string;
  signedUrl: string;
  token: string;
}> {
  const parsed = storageUploadRequestSchema.safeParse(payload);
  if (!parsed.success) {
    throw new HttpError(
      400,
      parsed.error.issues[0]?.message ?? "Invalid asset upload parameters.",
    );
  }

  const supabase = getSupabaseAdminClient(env);
  if (!supabase) {
    throw new HttpError(
      503,
      "Supabase Storage is not configured. Provide SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.",
    );
  }

  const { bucket, fileName } = parsed.data;
  const folder = bucket === "certificate-assets" ? "private" : "public";
  const objectPath = `${folder}/${Date.now()}-${fileName}`;

  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUploadUrl(objectPath);

  if (error || !data) {
    throw new HttpError(502, "Failed to issue signed Supabase upload URL.");
  }

  return {
    bucket,
    objectPath: data.path,
    signedUrl: data.signedUrl,
    token: data.token,
  };
}

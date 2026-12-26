import fs from "node:fs";
import path from "node:path";
import type {
  AdminStorageUploadResult,
  StorageBucketId,
} from "@portfolio/shared-types";
import { storageUploadRequestSchema } from "@portfolio/validation";
import type { BackendEnv } from "../../config/env.js";
import {
  getSupabaseAdminClient,
  requireSupabaseAdminClient,
} from "../../database/supabaseAdmin.js";
import { HttpError } from "../../middleware/errorHandler.js";
import { recordAdminActivity } from "../../services/activityLog.service.js";
import { validateUploadedBinary } from "../../utils/fileValidation.js";

const VALID_BUCKETS = new Set<StorageBucketId>([
  "profile-assets",
  "project-assets",
  "certificate-assets",
  "resume-assets",
  "portfolio-assets",
  "admin-uploads",
]);

function getDevUploadRoot(env: BackendEnv): string {
  if (env.devDataFile) {
    return path.join(path.dirname(env.devDataFile), "uploads");
  }
  return path.resolve(process.cwd(), ".data/uploads");
}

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
  const folder =
    bucket === "certificate-assets" || bucket === "admin-uploads"
      ? "private"
      : "public";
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

export async function uploadValidatedAdminAsset(
  env: BackendEnv,
  params: {
    bucketRaw: unknown;
    visibility?: unknown;
    fileBuffer: Buffer;
    originalFileName: string;
    actorUsername: string;
  },
): Promise<AdminStorageUploadResult> {
  const bucketStr =
    typeof params.bucketRaw === "string" ? params.bucketRaw.trim() : "";
  if (!VALID_BUCKETS.has(bucketStr as StorageBucketId)) {
    throw new HttpError(400, "Invalid target storage bucket.");
  }
  const bucket = bucketStr as StorageBucketId;

  const validated = validateUploadedBinary(
    bucket,
    params.fileBuffer,
    params.originalFileName,
  );
  if (!validated.ok) {
    throw new HttpError(400, validated.error);
  }

  const { mimeType, extension, safeBaseName, sizeBytes, buffer } = validated.file;
  // certificate-assets and admin-uploads are private buckets in Supabase Storage
  const wantPrivate =
    bucket === "admin-uploads" ||
    bucket === "certificate-assets" ||
    params.visibility === "private";
  const folder = wantPrivate ? "private" : "public";
  const objectPath = `${folder}/${Date.now()}-${safeBaseName}${extension}`;

  const supabase = requireSupabaseAdminClient(env, "upload files");
  if (supabase) {
    const uploadRes = await supabase.storage
      .from(bucket)
      .upload(objectPath, buffer, {
        contentType: mimeType,
        upsert: false,
      });

    if (uploadRes.error) {
      throw new HttpError(
        502,
        `Supabase Storage upload failed: ${uploadRes.error.message}`,
      );
    }

    let publicUrl: string | null = null;
    if (!wantPrivate && env.supabaseUrl) {
      const base = env.supabaseUrl.replace(/\/+$/, "");
      publicUrl = `${base}/storage/v1/object/public/${bucket}/${objectPath}`;
    } else {
      const signed = await supabase.storage
        .from(bucket)
        .createSignedUrl(objectPath, 3600);
      publicUrl = signed.data?.signedUrl ?? null;
    }

    await recordAdminActivity(env, {
      actorUsername: params.actorUsername,
      action: "upload_asset",
      entityType: "storage",
      entityId: `${bucket}/${objectPath}`,
      summary: `Uploaded verified ${mimeType} (${sizeBytes} B) to ${bucket}/${objectPath}.`,
    });

    return {
      ok: true,
      bucket,
      objectPath,
      publicUrl,
      isPrivate: wantPrivate,
      mimeType,
      sizeBytes,
    };
  }

  // Local dev filesystem fallback when SUPABASE_SERVICE_ROLE_KEY is absent
  const destPath = path.resolve(getDevUploadRoot(env), bucket, objectPath);
  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  fs.writeFileSync(destPath, buffer);

  await recordAdminActivity(env, {
    actorUsername: params.actorUsername,
    action: "upload_asset",
    entityType: "storage",
    entityId: `${bucket}/${objectPath}`,
    summary: `Uploaded verified ${mimeType} (${sizeBytes} B) to dev storage ${bucket}/${objectPath}.`,
  });

  const publicUrl = wantPrivate
    ? null
    : `/api/v1/storage/dev-object/${bucket}/${objectPath}`;

  return {
    ok: true,
    bucket,
    objectPath,
    publicUrl,
    isPrivate: wantPrivate,
    mimeType,
    sizeBytes,
  };
}

export async function resolvePrivateAssetSignedUrl(
  env: BackendEnv,
  bucket: string,
  objectPath: string,
): Promise<string> {
  if (!VALID_BUCKETS.has(bucket as StorageBucketId)) {
    throw new HttpError(400, "Invalid storage bucket.");
  }
  const normalizedPath = objectPath.replace(/^\/+/, "");
  if (normalizedPath.includes("..") || !normalizedPath) {
    throw new HttpError(400, "Invalid storage object path.");
  }

  const supabase = requireSupabaseAdminClient(env, "resolve private asset URL");
  if (supabase) {
    const { data, error } = await supabase.storage
      .from(bucket)
      .createSignedUrl(normalizedPath, 300);
    if (error || !data?.signedUrl) {
      throw new HttpError(404, "Requested document could not be signed.");
    }
    return data.signedUrl;
  }

  const devFile = readDevStoredObject(env, bucket, normalizedPath);
  if (!devFile) {
    throw new HttpError(404, "Requested dev file does not exist.");
  }
  return `/api/v1/storage/admin-object/${bucket}/${normalizedPath}`;
}

export function readDevStoredObject(
  env: BackendEnv,
  bucket: string,
  objectPath: string,
): { buffer: Buffer; mimeType: string } | null {
  if (!VALID_BUCKETS.has(bucket as StorageBucketId)) {
    return null;
  }
  const cleanRel = objectPath.replace(/^\/+/, "");
  if (cleanRel.includes("..") || !cleanRel) {
    return null;
  }
  const root = getDevUploadRoot(env);
  const fullPath = path.resolve(root, bucket, cleanRel);
  if (!fullPath.startsWith(root) || !fs.existsSync(fullPath)) {
    return null;
  }

  const ext = path.extname(fullPath).toLowerCase();
  const mimeType =
    ext === ".png"
      ? "image/png"
      : ext === ".jpg" || ext === ".jpeg"
        ? "image/jpeg"
        : ext === ".webp"
          ? "image/webp"
          : ext === ".svg"
            ? "image/svg+xml"
            : ext === ".pdf"
              ? "application/pdf"
              : ext === ".doc"
                ? "application/msword"
                : ext === ".docx"
                  ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  : "application/octet-stream";

  return { buffer: fs.readFileSync(fullPath), mimeType };
}

export function extractManagedStorageObjectPath(
  env: BackendEnv,
  bucket: StorageBucketId,
  urlOrPath: string | null | undefined,
): string | null {
  if (!urlOrPath) return null;
  const trimmed = urlOrPath.trim();
  if (!trimmed) return null;

  if (env.supabaseUrl) {
    const base = env.supabaseUrl.replace(/\/+$/, "");
    for (const kind of ["public", "sign"] as const) {
      const prefix = `${base}/storage/v1/object/${kind}/${bucket}/`;
      if (trimmed.startsWith(prefix)) {
        const rel = trimmed.slice(prefix.length).split("?")[0] ?? "";
        const normalized = decodeURIComponent(rel).replace(/^\/+/, "");
        return normalized && !normalized.includes("..") ? normalized : null;
      }
    }
  }

  const devPrefix = `/api/v1/storage/dev-object/${bucket}/`;
  if (trimmed.startsWith(devPrefix)) {
    const rel = decodeURIComponent(trimmed.slice(devPrefix.length).split("?")[0] ?? "");
    return rel && !rel.includes("..") ? rel : null;
  }

  if (trimmed.startsWith("public/") || trimmed.startsWith("private/")) {
    return trimmed.includes("..") ? null : trimmed;
  }

  return null;
}

export function deleteStoredDevObject(
  env: BackendEnv,
  bucket: StorageBucketId,
  objectPath: string | null | undefined,
): void {
  if (!objectPath) return;
  const cleanRel = objectPath.replace(/^\/+/, "");
  if (!cleanRel || cleanRel.includes("..")) return;
  const root = getDevUploadRoot(env);
  const fullPath = path.resolve(root, bucket, cleanRel);
  if (!fullPath.startsWith(root)) return;
  try {
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
    }
  } catch {
    // Non-fatal local dev cleanup
  }
}

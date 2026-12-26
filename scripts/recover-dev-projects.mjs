#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const DEV_DATA_DIR = path.join(ROOT_DIR, "apps/backend/.data");
const DEV_STORE_PATH = path.join(DEV_DATA_DIR, "dev-cms-store.json");
const DEV_UPLOADS_DIR = path.join(DEV_DATA_DIR, "uploads");
const DEST_BUCKET = "project-assets";

const STARTER_SLUGS = new Set([
  "unverse",
  "edgefnf",
  "smartinsight",
  "taskflow",
  "memory-hunt",
  "mern-job-portal",
]);

function loadEnvSafe() {
  const envPath = path.join(ROOT_DIR, ".env");
  if (fs.existsSync(envPath) && typeof process.loadEnvFile === "function") {
    process.loadEnvFile(envPath);
  }
}

function detectFormat(buffer) {
  if (!buffer || buffer.length < 12) return null;
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return "image/png";
  }
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }
  if (buffer.subarray(0, 5).toString("ascii") === "%PDF-") {
    return "application/pdf";
  }
  return null;
}

function parseDevObjectUrl(urlOrPath) {
  const prefix = "/api/v1/storage/dev-object/";
  if (!urlOrPath || typeof urlOrPath !== "string") return null;
  if (!urlOrPath.startsWith(prefix)) return null;
  const rel = urlOrPath.slice(prefix.length).replace(/^\/+/, "");
  const slashIdx = rel.indexOf("/");
  if (slashIdx <= 0) return null;
  return {
    bucket: rel.slice(0, slashIdx),
    objectPath: rel.slice(slashIdx + 1),
  };
}

async function main() {
  loadEnvSafe();

  const supabaseUrl = process.env.SUPABASE_URL?.trim()?.replace(/\/+$/, "");
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!supabaseUrl || !serviceKey) {
    throw new Error(
      "SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be configured in .env.",
    );
  }
  if (!fs.existsSync(DEV_STORE_PATH)) {
    throw new Error(`Local store not found at ${DEV_STORE_PATH}`);
  }

  const devStore = JSON.parse(fs.readFileSync(DEV_STORE_PATH, "utf8"));
  const recoveredProjects = Array.isArray(devStore.projects)
    ? devStore.projects
    : [];
  if (recoveredProjects.length === 0) {
    console.log("No local projects found to recover.");
    return;
  }

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // 1. Inspect existing projects, roles, and storage objects
  const [{ data: existingProjects, error: projErr }, { data: roleRows, error: roleErr }, { data: storageList, error: listErr }] =
    await Promise.all([
      supabase
        .from("projects")
        .select("id,slug,title,github_url,live_url,is_featured,is_published,display_order"),
      supabase.from("roles").select("id,slug"),
      supabase.storage.from(DEST_BUCKET).list("public", { limit: 200 }),
    ]);

  if (projErr) throw new Error(`Failed reading projects: ${projErr.message}`);
  if (roleErr) throw new Error(`Failed reading roles: ${roleErr.message}`);
  if (listErr) throw new Error(`Failed listing ${DEST_BUCKET}: ${listErr.message}`);

  const roleIdBySlug = new Map((roleRows ?? []).map((r) => [r.slug, r.id]));
  const existingProjectBySlug = new Map(
    (existingProjects ?? []).map((p) => [p.slug, p]),
  );
  const existingObjects = new Map(
    (storageList ?? []).map((obj) => [`public/${obj.name}`, obj]),
  );

  const summary = {
    sourceStoreProjects: recoveredProjects.length,
    filesUploaded: 0,
    filesReused: 0,
    projectsInserted: 0,
    projectsSkippedExisting: 0,
    starterTemplatesArchived: 0,
    mediaRowsInserted: 0,
    roleLinksInserted: 0,
    verifiedUrls: [],
    failed: [],
  };

  // 2. Non-destructively archive untouched starter seed templates so recovered projects display cleanly
  let archiveOffset = 101;
  for (const row of existingProjects ?? []) {
    if (
      STARTER_SLUGS.has(row.slug) &&
      !row.github_url &&
      !row.live_url &&
      (row.is_published || row.is_featured)
    ) {
      const { error: archErr } = await supabase
        .from("projects")
        .update({
          is_published: false,
          is_featured: false,
          display_order: archiveOffset++,
        })
        .eq("id", row.id);
      if (archErr) {
        summary.failed.push({ slug: row.slug, reason: archErr.message });
      } else {
        summary.starterTemplatesArchived += 1;
      }
    }
  }

  // 3. Upload local cover/gallery files & insert each recovered project safely
  for (const proj of recoveredProjects) {
    const slug = proj.id;
    const mediaInputs = Array.isArray(proj.media) && proj.media.length > 0
      ? proj.media
      : (proj.screenshots ?? []).map((url, idx) => ({
          id: `media-${idx + 1}`,
          url,
          caption: `${proj.title} cover`,
          mediaType: idx === 0 ? "thumbnail" : "screenshot",
          sortOrder: idx + 1,
        }));

    const resolvedStoragePaths = [];

    for (const item of mediaInputs) {
      const parsed = parseDevObjectUrl(item.url);
      if (!parsed) {
        resolvedStoragePaths.push({
          bucket: DEST_BUCKET,
          path: item.url,
          caption: item.caption ?? `${proj.title} visual`,
          mediaType: item.mediaType === "presentation" ? "document" : (item.mediaType || "thumbnail"),
          sortOrder: item.sortOrder ?? 1,
        });
        continue;
      }

      const localFilePath = path.resolve(
        DEV_UPLOADS_DIR,
        parsed.bucket,
        parsed.objectPath,
      );
      if (!fs.existsSync(localFilePath)) {
        summary.failed.push({
          slug,
          reason: `Local upload file missing: ${localFilePath}`,
        });
        continue;
      }

      const buf = fs.readFileSync(localFilePath);
      const mimeType = detectFormat(buf);
      if (!mimeType) {
        summary.failed.push({
          slug,
          reason: `Invalid file signature for ${parsed.objectPath}`,
        });
        continue;
      }

      const existingObj = existingObjects.get(parsed.objectPath);
      const sameSize =
        existingObj && Number(existingObj.metadata?.size ?? -1) === buf.length;

      if (sameSize) {
        summary.filesReused += 1;
      } else {
        const { error: upErr } = await supabase.storage
          .from(DEST_BUCKET)
          .upload(parsed.objectPath, buf, {
            contentType: mimeType,
            upsert: Boolean(existingObj),
          });
        if (upErr) {
          summary.failed.push({
            slug,
            reason: `Storage upload failed (${parsed.objectPath}): ${upErr.message}`,
          });
          continue;
        }
        summary.filesUploaded += 1;
        existingObjects.set(parsed.objectPath, {
          name: path.posix.basename(parsed.objectPath),
          metadata: { size: buf.length, mimetype: mimeType },
        });
      }

      resolvedStoragePaths.push({
        bucket: DEST_BUCKET,
        path: parsed.objectPath,
        caption: item.caption ?? `${proj.title} cover`,
        mediaType: item.mediaType === "presentation" ? "document" : (item.mediaType || "thumbnail"),
        sortOrder: item.sortOrder ?? 1,
      });
    }

    const existing = existingProjectBySlug.get(slug);
    let projectUuid = existing?.id ?? null;

    if (existing) {
      summary.projectsSkippedExisting += 1;
    } else {
      const insertRow = {
        slug,
        number_label: String(Math.max(1, proj.displayOrder || 1)).padStart(2, "0"),
        title: proj.title,
        subtitle: proj.subtitle || proj.category || "Software Project",
        category_label: proj.category || "Full Stack Development",
        short_caption: proj.shortDescription,
        summary: proj.description,
        overview: proj.documentationSummary || proj.description,
        highlights: Array.isArray(proj.verifiedHighlights)
          ? proj.verifiedHighlights
          : [],
        tech_stack: Array.isArray(proj.technologies) ? proj.technologies : [],
        skills: Array.isArray(proj.skills) ? proj.skills : [],
        thumbnail_storage_path: resolvedStoragePaths[0]?.path ?? null,
        github_url: proj.githubUrl || null,
        live_url: proj.liveUrl || null,
        docs_url: proj.documentationUrl || null,
        case_study_url: proj.caseStudyUrl || null,
        accent_tone: "gold",
        is_featured: Boolean(proj.featured),
        is_published: proj.isPublished !== false,
        display_order: Number(proj.displayOrder ?? 1),
      };

      const { data: inserted, error: insErr } = await supabase
        .from("projects")
        .insert(insertRow)
        .select("id")
        .single();

      if (insErr || !inserted) {
        summary.failed.push({
          slug,
          reason: `Project insert failed: ${insErr?.message ?? "unknown error"}`,
        });
        continue;
      }

      projectUuid = inserted.id;
      existingProjectBySlug.set(slug, { id: projectUuid, slug });
      summary.projectsInserted += 1;
    }

    if (projectUuid) {
      // Ensure project_media rows exist without duplicating
      const { data: existingMedia } = await supabase
        .from("project_media")
        .select("storage_path")
        .eq("project_id", projectUuid);
      const mediaPathSet = new Set(
        (existingMedia ?? []).map((m) => m.storage_path),
      );

      for (const m of resolvedStoragePaths) {
        if (mediaPathSet.has(m.path)) continue;
        const { error: mediaErr } = await supabase.from("project_media").insert({
          project_id: projectUuid,
          media_type: m.mediaType,
          storage_bucket: m.bucket,
          storage_path: m.path,
          alt_text: `${proj.title} cover`,
          caption: m.caption,
          display_order: m.sortOrder,
          is_public: true,
        });
        if (mediaErr) {
          summary.failed.push({ slug, reason: `Media insert failed: ${mediaErr.message}` });
        } else {
          mediaPathSet.add(m.path);
          summary.mediaRowsInserted += 1;
        }
      }

      // Ensure role_projects rows exist without duplicating
      const { data: existingRoleLinks } = await supabase
        .from("role_projects")
        .select("role_id")
        .eq("project_id", projectUuid);
      const existingRoleIds = new Set(
        (existingRoleLinks ?? []).map((rl) => rl.role_id),
      );

      const targetRoles = Array.isArray(proj.relatedRoleIds)
        ? proj.relatedRoleIds
        : [];
      for (let i = 0; i < targetRoles.length; i++) {
        const roleId = roleIdBySlug.get(targetRoles[i]);
        if (!roleId || existingRoleIds.has(roleId)) continue;
        const { error: rpErr } = await supabase.from("role_projects").insert({
          role_id: roleId,
          project_id: projectUuid,
          resource_kind: "project",
          display_order: Number(proj.displayOrder ?? i + 1),
        });
        if (rpErr) {
          summary.failed.push({ slug, reason: `Role link failed: ${rpErr.message}` });
        } else {
          existingRoleIds.add(roleId);
          summary.roleLinksInserted += 1;
        }
      }
    }

    // Verify public asset HTTP reachability
    if (resolvedStoragePaths[0]?.path) {
      const publicUrl = `${supabaseUrl}/storage/v1/object/public/${DEST_BUCKET}/${resolvedStoragePaths[0].path}`;
      const head = await fetch(publicUrl, { method: "HEAD" });
      summary.verifiedUrls.push({
        slug,
        status: head.status,
        contentType: head.headers.get("content-type"),
        url: publicUrl,
      });
    }
  }

  console.log(JSON.stringify(summary, null, 2));
  if (summary.failed.length > 0) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error("Project recovery failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});

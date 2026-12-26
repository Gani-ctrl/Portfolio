#!/usr/bin/env node
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const DEST_BUCKET = "certificate-assets";

/**
 * Curated, visually verified metadata extracted directly from the original
 * certificate images in source project `Ganesh Portfolio` (`gglhdkdcidqbplyeqiun`).
 */
const VERIFIED_CERTIFICATE_MAP = new Map([
  [
    "cert-1782659674123-HTML CSS JS .png",
    {
      slug: "infosys-html5-css3-bootstrap-javascript",
      title: "HTML5, CSS3 with Bootstrap & JavaScript",
      issuer: "Infosys Springboard",
      issuerKey: "generic",
      credentialCode: "HTML/CSS/JS",
      credentialId: null,
      issueDate: "2023-09-25",
      verifyUrl: "https://verify.onwingspan.com",
      accentTone: "cyan",
      summary:
        "Course completion certificate covering HTML5, CSS3 with Bootstrap, and JavaScript via Infosys Springboard (completed Sep 20, 2023).",
    },
  ],
  [
    "cert-1782659696291-SQL Basic.png",
    {
      slug: "hackerrank-sql-intermediate",
      title: "SQL (Intermediate)",
      issuer: "HackerRank",
      issuerKey: "generic",
      credentialCode: "SQL",
      credentialId: "ADE7B398BC7F",
      issueDate: "2025-08-17",
      verifyUrl: null,
      accentTone: "emerald",
      summary:
        "Verified HackerRank skill certification passing the SQL (Intermediate) assessment.",
    },
  ],
  [
    "cert-1782659704615-Java Basics.png",
    {
      slug: "hackerrank-java-basic",
      title: "Java (Basic)",
      issuer: "HackerRank",
      issuerKey: "generic",
      credentialCode: "Java",
      credentialId: "2E280CEB43D5",
      issueDate: "2025-08-17",
      verifyUrl: null,
      accentTone: "emerald",
      summary:
        "Verified HackerRank skill certification passing the Java (Basic) programming assessment.",
    },
  ],
  [
    "cert-1782659765321-NodeJS.png",
    {
      slug: "infosys-nodejs",
      title: "Node.js",
      issuer: "Infosys Springboard",
      issuerKey: "generic",
      credentialCode: "Node.js",
      credentialId: null,
      issueDate: "2024-10-01",
      verifyUrl: "https://verify.onwingspan.com",
      accentTone: "cyan",
      summary:
        "Course completion certificate for Node.js application development through Infosys Springboard.",
    },
  ],
  [
    "cert-1782659776011-Server side nodeJs.png",
    {
      slug: "infosys-server-side-nodejs",
      title: "Server-side Programming with Node.js for Beginners",
      issuer: "Infosys Springboard",
      issuerKey: "generic",
      credentialCode: "Node.js Backend",
      credentialId: null,
      issueDate: "2024-11-12",
      verifyUrl: "https://verify.onwingspan.com",
      accentTone: "cyan",
      summary:
        "Course completion certificate for Server-side Programming with Node.js for Beginners via Infosys Springboard (completed Oct 1, 2024).",
    },
  ],
  [
    "cert-1782659784074-mondb.png",
    {
      slug: "infosys-learning-mongodb",
      title: "Learning MongoDB",
      issuer: "Infosys Springboard",
      issuerKey: "generic",
      credentialCode: "MongoDB",
      credentialId: null,
      issueDate: "2024-11-12",
      verifyUrl: "https://verify.onwingspan.com",
      accentTone: "cyan",
      summary:
        "Course completion certificate for Learning MongoDB database modeling and querying via Infosys Springboard (completed Oct 1, 2024).",
    },
  ],
  [
    "cert-1782659807343-Cisco Python.png",
    {
      slug: "cisco-pcap-python",
      title: "PCAP — Programming Essentials in Python",
      issuer: "Cisco Networking Academy",
      issuerKey: "generic",
      credentialCode: "PCAP",
      credentialId: null,
      issueDate: "2024-03-14",
      verifyUrl: null,
      accentTone: "blue",
      summary:
        "Completed Cisco Networking Academy Partner PCAP — Programming Essentials in Python curriculum.",
    },
  ],
  [
    "cert-1782659820822-Biztron Intern.png",
    {
      slug: "biztron-mern-stack-internship",
      title: "MERN Stack Technologies Internship (120 Hours)",
      issuer: "Biztron Softech",
      issuerKey: "custom",
      credentialCode: "MERN Internship",
      credentialId: null,
      issueDate: "2024-07-20",
      verifyUrl: null,
      accentTone: "violet",
      summary:
        "Completed a 4-week, 120-hour internship on MERN Stack Technologies (Jun 24 – Jul 20, 2024) organized by Biztron Softech.",
    },
  ],
  [
    "cert-1782659834669-Prodigy.png",
    {
      slug: "prodigy-android-development-internship",
      title: "Android Development Internship",
      issuer: "Prodigy InfoTech",
      issuerKey: "custom",
      credentialCode: "Android Internship",
      credentialId: "PIT/JUL24/24468",
      issueDate: "2024-08-16",
      verifyUrl: null,
      accentTone: "violet",
      summary:
        "Completed a 1-month Android Development internship at Prodigy InfoTech (Jul 15 – Aug 15, 2024).",
    },
  ],
  [
    "cert-1782659842584-Edubot.png",
    {
      slug: "edubot-web-development-lms",
      title: "Corporate On-Campus Program — Web Development (Edubot LMS)",
      issuer: "Edubot Station Pvt. Ltd.",
      issuerKey: "custom",
      credentialCode: "Web Dev Program",
      credentialId: null,
      issueDate: "2025-07-19",
      verifyUrl: null,
      accentTone: "gold",
      summary:
        "Completed Corporate On-Campus Program in Web Development (Dec 2024 – Mar 2025), contributing React, Tailwind CSS, and Shadcn UI screens for Edubot LMS.",
    },
  ],
]);

const KNOWN_DUPLICATE_OBJECT_NAMES = new Map([
  ["cert-1782659852963-AWS.png", "aws-clf-c01"],
  ["cert-1782659861169-CSA.png", "servicenow-csa"],
]);

function loadEnvFileSafe() {
  const envPath = path.join(ROOT_DIR, ".env");
  if (fs.existsSync(envPath) && typeof process.loadEnvFile === "function") {
    process.loadEnvFile(envPath);
  }
}

function normalizeUrl(raw) {
  const trimmed = raw?.trim();
  if (!trimmed || trimmed.includes("YOUR_PROJECT_REF")) return null;
  return trimmed.replace(/\/+$/, "");
}

function normalizeSecret(raw) {
  const trimmed = raw?.trim();
  if (
    !trimmed ||
    trimmed.startsWith("your_") ||
    trimmed.startsWith("your-") ||
    trimmed.includes("replace-with-")
  ) {
    return null;
  }
  return trimmed;
}

function sha256Hex(buffer) {
  return crypto.createHash("sha256").update(buffer).digest("hex");
}

function detectFormatFromMagicBytes(buffer) {
  if (!buffer || buffer.length < 12) {
    return null;
  }
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mimeType: "image/jpeg", ext: ".jpg" };
  }
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return { mimeType: "image/png", ext: ".png" };
  }
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { mimeType: "image/webp", ext: ".webp" };
  }
  if (buffer.subarray(0, 5).toString("ascii") === "%PDF-") {
    return { mimeType: "application/pdf", ext: ".pdf" };
  }
  return null;
}

function slugify(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
}

function decodeObjectName(imgUrl) {
  const rawSegment = imgUrl.split("/").pop() ?? "";
  const cleanSegment = rawSegment.split("?")[0] ?? rawSegment;
  return decodeURIComponent(cleanSegment);
}

async function downloadSourceAsset(imgUrl, sourceClient, sourceBucket) {
  const res = await fetch(imgUrl);
  if (res.ok) {
    return Buffer.from(await res.arrayBuffer());
  }
  const objectName = decodeObjectName(imgUrl);
  const { data, error } = await sourceClient.storage
    .from(sourceBucket)
    .download(objectName);
  if (error || !data) {
    throw new Error(
      `Failed downloading "${objectName}" (HTTP ${res.status}): ${error?.message ?? "unavailable"}`,
    );
  }
  return Buffer.from(await data.arrayBuffer());
}

async function runMigration() {
  loadEnvFileSafe();

  const sourceUrl = normalizeUrl(process.env.SOURCE_SUPABASE_URL);
  const sourceKey =
    normalizeSecret(process.env.SOURCE_SUPABASE_SERVICE_ROLE_KEY) ??
    normalizeSecret(process.env.SOURCE_SUPABASE_ANON_KEY);

  const destUrl = normalizeUrl(process.env.SUPABASE_URL);
  const destServiceKey = normalizeSecret(process.env.SUPABASE_SERVICE_ROLE_KEY);

  if (!sourceUrl || !sourceKey) {
    throw new Error(
      "Missing SOURCE_SUPABASE_URL or SOURCE_SUPABASE_ANON_KEY / SOURCE_SUPABASE_SERVICE_ROLE_KEY in .env.",
    );
  }
  if (!destUrl || !destServiceKey) {
    throw new Error(
      "Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY for destination Supabase in .env.",
    );
  }

  const sameProject = sourceUrl === destUrl;
  const sourceClient = createClient(sourceUrl, sourceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const destClient = createClient(destUrl, destServiceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // 1. Fetch source certificates (read-only)
  const { data: sourceRows, error: srcErr } = await sourceClient
    .from("certificates")
    .select("id,Img,created_at")
    .order("id", { ascending: true });

  if (srcErr || !sourceRows) {
    throw new Error(
      `Failed reading source certificates: ${srcErr?.message ?? "no rows returned"}`,
    );
  }

  // 2. Inspect existing destination certificates & storage objects
  const { data: existingDestRows, error: destListErr } = await destClient
    .from("certificates")
    .select(
      "id,slug,title,credential_id,display_order,preview_storage_bucket,preview_storage_path",
    )
    .order("display_order", { ascending: true });

  if (destListErr || !existingDestRows) {
    throw new Error(
      `Failed reading destination certificates: ${destListErr?.message ?? "unknown error"}`,
    );
  }

  const { data: existingStorageItems, error: storageListErr } =
    await destClient.storage
      .from(DEST_BUCKET)
      .list("private", { limit: 200, sortBy: { column: "name", order: "asc" } });

  if (storageListErr) {
    throw new Error(
      `Failed listing destination storage "${DEST_BUCKET}": ${storageListErr.message}`,
    );
  }

  const existingBySlug = new Map(existingDestRows.map((r) => [r.slug, r]));
  const existingByCredentialId = new Set(
    existingDestRows
      .map((r) => r.credential_id?.trim().toLowerCase())
      .filter(Boolean),
  );
  const existingPrivateObjects = new Map(
    (existingStorageItems ?? []).map((item) => [`private/${item.name}`, item]),
  );

  let maxDisplayOrder = existingDestRows.reduce(
    (max, r) => Math.max(max, Number(r.display_order ?? 0)),
    0,
  );

  // Build local binary duplicate hashes for AWS/ServiceNow
  const duplicateShaToSlug = new Map();
  const localChecks = [
    {
      file: path.join(
        ROOT_DIR,
        "apps/frontend/public/images/certificates/aws-clf-c01.jpg",
      ),
      slug: "aws-clf-c01",
    },
    {
      file: path.join(
        ROOT_DIR,
        "apps/frontend/public/images/certificates/servicenow-csa.jpg",
      ),
      slug: "servicenow-csa",
    },
  ];
  for (const entry of localChecks) {
    if (fs.existsSync(entry.file)) {
      duplicateShaToSlug.set(
        sha256Hex(fs.readFileSync(entry.file)),
        entry.slug,
      );
    }
  }

  const summary = {
    sourceProject: sourceUrl,
    destinationProject: destUrl,
    sameProject,
    destinationBucket: DEST_BUCKET,
    totalSourceRecords: sourceRows.length,
    existingDestinationBefore: existingDestRows.length,
    filesUploaded: 0,
    filesReused: 0,
    recordsInserted: 0,
    skippedDuplicates: [],
    skippedExisting: [],
    failed: [],
    migratedItems: [],
    verifiedSignedUrls: 0,
    totalDestinationAfter: existingDestRows.length,
  };

  for (const srcRow of sourceRows) {
    const imgUrl = typeof srcRow.Img === "string" ? srcRow.Img.trim() : "";
    if (!imgUrl) {
      summary.failed.push({
        sourceId: srcRow.id,
        reason: "Missing Img URL on source record.",
      });
      continue;
    }

    const objectName = decodeObjectName(imgUrl);

    try {
      const buffer = await downloadSourceAsset(
        imgUrl,
        sourceClient,
        "certificate-images",
      );
      const format = detectFormatFromMagicBytes(buffer);
      if (!format) {
        summary.failed.push({
          sourceId: srcRow.id,
          objectName,
          reason: "Unrecognized binary image/PDF signature.",
        });
        continue;
      }

      const fileSha = sha256Hex(buffer);
      const dupSlugByHash = duplicateShaToSlug.get(fileSha);
      const dupSlugByName = KNOWN_DUPLICATE_OBJECT_NAMES.get(objectName);
      const dupSlug = dupSlugByHash ?? dupSlugByName;

      if (dupSlug && existingBySlug.has(dupSlug)) {
        summary.skippedDuplicates.push({
          sourceId: srcRow.id,
          sourceFile: objectName,
          matchedExistingSlug: dupSlug,
          reason: dupSlugByHash
            ? "Identical SHA-256 binary duplicate of existing destination certificate."
            : "Matches existing destination certificate.",
        });
        continue;
      }

      const mapped = VERIFIED_CERTIFICATE_MAP.get(objectName) ?? {
        slug: slugify(objectName.replace(/^cert-\d+-/, "").replace(/\.[^.]+$/, "")),
        title: objectName.replace(/^cert-\d+-/, "").replace(/\.[^.]+$/, "").trim(),
        issuer: "Verified Issuer",
        issuerKey: "generic",
        credentialCode: null,
        credentialId: null,
        issueDate:
          typeof srcRow.created_at === "string"
            ? srcRow.created_at.slice(0, 10)
            : null,
        verifyUrl: null,
        accentTone: "gold",
        summary: "Migrated verified certificate record.",
      };

      const existingRecord = existingBySlug.get(mapped.slug);
      const credMatch =
        mapped.credentialId &&
        existingByCredentialId.has(mapped.credentialId.toLowerCase());

      if (existingRecord || credMatch) {
        summary.skippedExisting.push({
          sourceId: srcRow.id,
          slug: mapped.slug,
          title: mapped.title,
          reason: "Already exists in destination public.certificates.",
        });
        continue;
      }

      const destPath = sameProject
        ? `certificate-images/${objectName}`
        : `private/${mapped.slug}${format.ext}`;

      if (!sameProject) {
        const alreadyStored = existingPrivateObjects.get(destPath);
        const sameSize =
          alreadyStored &&
          Number(alreadyStored.metadata?.size ?? -1) === buffer.length;

        if (sameSize) {
          summary.filesReused += 1;
        } else {
          const { error: uploadErr } = await destClient.storage
            .from(DEST_BUCKET)
            .upload(destPath, buffer, {
              contentType: format.mimeType,
              upsert: Boolean(alreadyStored),
            });

          if (uploadErr) {
            summary.failed.push({
              sourceId: srcRow.id,
              slug: mapped.slug,
              reason: `Storage upload failed: ${uploadErr.message}`,
            });
            continue;
          }
          summary.filesUploaded += 1;
          existingPrivateObjects.set(destPath, {
            name: path.posix.basename(destPath),
            metadata: { size: buffer.length, mimetype: format.mimeType },
          });
        }
      }

      maxDisplayOrder += 1;
      const insertRow = {
        slug: mapped.slug,
        title: mapped.title,
        issuer: mapped.issuer,
        issuer_key: mapped.issuerKey,
        credential_code: mapped.credentialCode,
        credential_id: mapped.credentialId,
        issue_date: mapped.issueDate,
        summary: mapped.summary,
        verify_url: mapped.verifyUrl,
        preview_storage_bucket: sameProject ? "certificate-images" : DEST_BUCKET,
        preview_storage_path: destPath,
        pdf_storage_bucket: DEST_BUCKET,
        pdf_storage_path: null,
        accent_tone: mapped.accentTone,
        display_order: maxDisplayOrder,
        is_published: true,
      };

      const { error: insertErr } = await destClient
        .from("certificates")
        .insert(insertRow);

      if (insertErr) {
        summary.failed.push({
          sourceId: srcRow.id,
          slug: mapped.slug,
          reason: `Database insert failed: ${insertErr.message}`,
        });
        continue;
      }

      existingBySlug.set(mapped.slug, insertRow);
      if (mapped.credentialId) {
        existingByCredentialId.add(mapped.credentialId.toLowerCase());
      }
      summary.recordsInserted += 1;

      // Verify signed retrieval works via destination Supabase Storage
      const { data: signedData, error: signedErr } = await destClient.storage
        .from(DEST_BUCKET)
        .createSignedUrl(destPath, 120);

      let verifiedHttpStatus = null;
      let verifiedContentType = null;
      if (!signedErr && signedData?.signedUrl) {
        const checkRes = await fetch(signedData.signedUrl, { method: "HEAD" });
        verifiedHttpStatus = checkRes.status;
        verifiedContentType = checkRes.headers.get("content-type");
        if (checkRes.ok) {
          summary.verifiedSignedUrls += 1;
        }
      }

      summary.migratedItems.push({
        sourceId: srcRow.id,
        slug: mapped.slug,
        title: mapped.title,
        issuer: mapped.issuer,
        storagePath: destPath,
        contentType: format.mimeType,
        bytes: buffer.length,
        displayOrder: maxDisplayOrder,
        verifiedHttpStatus,
        verifiedContentType,
      });
    } catch (err) {
      summary.failed.push({
        sourceId: srcRow.id,
        objectName,
        reason: err instanceof Error ? err.message : String(err),
      });
    }
  }

  const { count: afterCount } = await destClient
    .from("certificates")
    .select("id", { count: "exact", head: true });
  summary.totalDestinationAfter = afterCount ?? summary.totalDestinationAfter;

  console.log(JSON.stringify(summary, null, 2));
  if (summary.failed.length > 0) {
    process.exitCode = 1;
  }
}

runMigration().catch((err) => {
  console.error("Certificate migration failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});

import path from "node:path";
import type { StorageBucketId } from "@portfolio/shared-types";

export interface BucketUploadPolicy {
  maxBytes: number;
  allowedMimes: string[];
  isPrivateDefault: boolean;
}

export const STORAGE_BUCKET_POLICIES: Record<StorageBucketId, BucketUploadPolicy> = {
  "profile-assets": {
    maxBytes: 5 * 1024 * 1024,
    allowedMimes: ["image/jpeg", "image/png", "image/webp"],
    isPrivateDefault: false,
  },
  "project-assets": {
    maxBytes: 10 * 1024 * 1024,
    allowedMimes: [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/svg+xml",
      "application/pdf",
    ],
    isPrivateDefault: false,
  },
  "certificate-assets": {
    maxBytes: 10 * 1024 * 1024,
    allowedMimes: ["image/jpeg", "image/png", "image/webp", "application/pdf"],
    isPrivateDefault: true,
  },
  "resume-assets": {
    maxBytes: 5 * 1024 * 1024,
    allowedMimes: ["application/pdf"],
    isPrivateDefault: false,
  },
  "portfolio-assets": {
    maxBytes: 8 * 1024 * 1024,
    allowedMimes: [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/svg+xml",
      "application/pdf",
    ],
    isPrivateDefault: false,
  },
  "admin-uploads": {
    maxBytes: 10 * 1024 * 1024,
    allowedMimes: [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/svg+xml",
      "application/pdf",
    ],
    isPrivateDefault: true,
  },
};

const MIME_TO_EXTENSIONS: Record<string, string[]> = {
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
  "image/webp": [".webp"],
  "image/svg+xml": [".svg"],
  "application/pdf": [".pdf"],
};

export interface ValidatedUploadFile {
  mimeType: string;
  extension: string;
  safeBaseName: string;
  sizeBytes: number;
  buffer: Buffer;
}

function isSafeSvgBuffer(buffer: Buffer): boolean {
  if (buffer.length < 16 || buffer.length > 512 * 1024) {
    return false;
  }
  const text = buffer.toString("utf8").trim();
  const lower = text.toLowerCase();
  if (!lower.includes("<svg") || !lower.includes("</svg>")) {
    return false;
  }
  // Reject executable scripts, inline event handlers, foreignObject, and javascript: URIs
  const forbidden =
    /<script[\s>]|<foreignobject[\s>]|<iframe[\s>]|<object[\s>]|<embed[\s>]|on[a-z]+\s*=|javascript:/i;
  return !forbidden.test(text);
}

export function detectVerifiedMimeType(
  buffer: Buffer,
  originalFileName: string,
): { mimeType: string | null; reason?: string } {
  if (!buffer || buffer.length === 0) {
    return { mimeType: null, reason: "Uploaded file is empty." };
  }

  // PNG signature: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { mimeType: "image/png" };
  }

  // JPEG signature: FF D8 FF
  if (
    buffer.length >= 4 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return { mimeType: "image/jpeg" };
  }

  // WebP signature: RIFF....WEBP
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { mimeType: "image/webp" };
  }

  // PDF signature: %PDF- plus structural trailer check to reject tiny/empty fakes
  if (
    buffer.length >= 128 &&
    buffer.subarray(0, 5).toString("ascii") === "%PDF-"
  ) {
    const tailWindow = buffer
      .subarray(Math.max(0, buffer.length - 1024))
      .toString("latin1");
    if (!tailWindow.includes("%%EOF")) {
      return {
        mimeType: null,
        reason: "PDF document is truncated or invalid (missing EOF marker).",
      };
    }
    return { mimeType: "application/pdf" };
  }

  const ext = path.extname(originalFileName).toLowerCase();
  if (ext === ".svg") {
    if (!isSafeSvgBuffer(buffer)) {
      return {
        mimeType: null,
        reason: "SVG file failed strict XML/security sanitization.",
      };
    }
    return { mimeType: "image/svg+xml" };
  }

  return {
    mimeType: null,
    reason: "Unsupported or unrecognized file signature.",
  };
}

export function validateUploadedBinary(
  bucket: StorageBucketId,
  buffer: Buffer,
  originalFileName: string,
): { ok: true; file: ValidatedUploadFile } | { ok: false; error: string } {
  const policy = STORAGE_BUCKET_POLICIES[bucket];
  if (!policy) {
    return { ok: false, error: `Unknown target bucket "${bucket}".` };
  }

  if (buffer.length <= 0) {
    return { ok: false, error: "File cannot be empty." };
  }

  if (buffer.length > policy.maxBytes) {
    const maxMb = Math.round((policy.maxBytes / (1024 * 1024)) * 10) / 10;
    return {
      ok: false,
      error: `File exceeds the ${maxMb} MiB limit for bucket "${bucket}".`,
    };
  }

  const detection = detectVerifiedMimeType(buffer, originalFileName);
  if (!detection.mimeType) {
    return {
      ok: false,
      error: detection.reason ?? "Invalid or unsupported file format.",
    };
  }

  if (!policy.allowedMimes.includes(detection.mimeType)) {
    return {
      ok: false,
      error: `Detected file type ${detection.mimeType} is not allowed in "${bucket}".`,
    };
  }

  const ext = path.extname(originalFileName).toLowerCase();
  const validExts = MIME_TO_EXTENSIONS[detection.mimeType] ?? [];
  if (ext && !validExts.includes(ext)) {
    return {
      ok: false,
      error: `File extension "${ext}" does not match detected file content (${detection.mimeType}).`,
    };
  }

  const base = path
    .basename(originalFileName, ext)
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

  return {
    ok: true,
    file: {
      mimeType: detection.mimeType,
      extension: ext || validExts[0] || "",
      safeBaseName: base || "asset",
      sizeBytes: buffer.length,
      buffer,
    },
  };
}

const CONTACT_ALLOWED_MIMES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "image/png",
  "image/jpeg",
  "image/webp",
]);

const CONTACT_MIME_TO_EXTS: Record<string, string[]> = {
  "application/pdf": [".pdf"],
  "application/msword": [".doc"],
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
  "image/png": [".png"],
  "image/jpeg": [".jpg", ".jpeg"],
  "image/webp": [".webp"],
};

function detectContactAttachmentMime(
  buffer: Buffer,
  originalFileName: string,
): { mimeType: string | null; reason?: string } {
  // Check standard binary signatures (PDF, PNG, JPEG, WebP) first
  const ext = path.extname(originalFileName).toLowerCase();
  if (ext !== ".svg") {
    const standard = detectVerifiedMimeType(buffer, originalFileName);
    if (standard.mimeType && CONTACT_ALLOWED_MIMES.has(standard.mimeType)) {
      return standard;
    }
    if (standard.reason && ext === ".pdf") {
      return standard;
    }
  }

  // Legacy Word (.doc): Compound File Binary Format header D0 CF 11 E0 A1 B1 1A E1
  if (
    buffer.length >= 512 &&
    buffer[0] === 0xd0 &&
    buffer[1] === 0xcf &&
    buffer[2] === 0x11 &&
    buffer[3] === 0xe0 &&
    buffer[4] === 0xa1 &&
    buffer[5] === 0xb1 &&
    buffer[6] === 0x1a &&
    buffer[7] === 0xe1
  ) {
    return { mimeType: "application/msword" };
  }

  // Word OpenXML (.docx): ZIP magic bytes PK\x03\x04 + OOXML markers inside archive
  if (
    buffer.length >= 64 &&
    buffer[0] === 0x50 &&
    buffer[1] === 0x4b &&
    buffer[2] === 0x03 &&
    buffer[3] === 0x04
  ) {
    const asciiView = buffer.toString("latin1");
    if (
      asciiView.includes("[Content_Types].xml") ||
      asciiView.includes("word/")
    ) {
      return {
        mimeType:
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      };
    }
  }

  return {
    mimeType: null,
    reason:
      "Unsupported file content. Only verified PDF, DOC, DOCX, PNG, JPG, and WebP files are accepted.",
  };
}

export function validateContactAttachmentBinary(
  buffer: Buffer,
  originalFileName: string,
): { ok: true; file: ValidatedUploadFile } | { ok: false; error: string } {
  const maxBytes = 10 * 1024 * 1024;
  if (!buffer || buffer.length <= 0) {
    return { ok: false, error: `Attachment "${originalFileName}" cannot be empty.` };
  }
  if (buffer.length > maxBytes) {
    return {
      ok: false,
      error: `Attachment "${originalFileName}" exceeds the 10 MB limit.`,
    };
  }

  const detected = detectContactAttachmentMime(buffer, originalFileName);
  if (!detected.mimeType) {
    return {
      ok: false,
      error: detected.reason ?? "Unsupported attachment format.",
    };
  }

  const ext = path.extname(originalFileName).toLowerCase();
  const validExts = CONTACT_MIME_TO_EXTS[detected.mimeType] ?? [];
  if (!ext || !validExts.includes(ext)) {
    return {
      ok: false,
      error: `File extension "${ext || "missing"}" does not match verified content (${detected.mimeType}).`,
    };
  }

  const safeBase = path
    .basename(originalFileName, ext)
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

  return {
    ok: true,
    file: {
      mimeType: detected.mimeType,
      extension: ext,
      safeBaseName: safeBase || "attachment",
      sizeBytes: buffer.length,
      buffer,
    },
  };
}

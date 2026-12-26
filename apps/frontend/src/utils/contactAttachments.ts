/**
 * Client-side metadata pre-validation for contact form attachments.
 * Keep aligned with `CONTACT_ATTACHMENT_LIMITS` and
 * `validateContactAttachmentMetadata` in `@portfolio/validation`.
 */
export const CONTACT_ATTACHMENT_LIMITS = {
  maxFiles: 3,
  maxTotalBytes: 10 * 1024 * 1024,
  maxFileBytes: 10 * 1024 * 1024,
  allowedExtensions: [".pdf", ".doc", ".docx", ".png", ".jpg", ".jpeg", ".webp"],
  allowedMimeTypes: [
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "image/png",
    "image/jpeg",
    "image/webp",
  ],
} as const;

export function validateContactAttachmentMetadata(
  files: Array<{ name: string; size: number; type?: string }>,
): { ok: true } | { ok: false; error: string } {
  if (files.length > CONTACT_ATTACHMENT_LIMITS.maxFiles) {
    return {
      ok: false,
      error: `You can attach up to ${CONTACT_ATTACHMENT_LIMITS.maxFiles} files per message.`,
    };
  }

  let totalBytes = 0;
  for (const file of files) {
    if (!file.name || file.size <= 0) {
      return {
        ok: false,
        error: `Attached file "${file.name || "unknown"}" is empty.`,
      };
    }
    if (file.size > CONTACT_ATTACHMENT_LIMITS.maxFileBytes) {
      return {
        ok: false,
        error: `"${file.name}" exceeds the 10 MB per-file limit.`,
      };
    }
    totalBytes += file.size;

    const dotIdx = file.name.lastIndexOf(".");
    const ext = dotIdx >= 0 ? file.name.slice(dotIdx).toLowerCase() : "";
    if (
      !ext ||
      !(CONTACT_ATTACHMENT_LIMITS.allowedExtensions as readonly string[]).includes(
        ext,
      )
    ) {
      return {
        ok: false,
        error: `"${file.name}" is not a supported format. Allowed: PDF, DOC, DOCX, PNG, JPG, WebP.`,
      };
    }

    if (
      file.type &&
      !(CONTACT_ATTACHMENT_LIMITS.allowedMimeTypes as readonly string[]).includes(
        file.type.toLowerCase(),
      )
    ) {
      return {
        ok: false,
        error: `"${file.name}" has an unsupported MIME type (${file.type}).`,
      };
    }
  }

  if (totalBytes > CONTACT_ATTACHMENT_LIMITS.maxTotalBytes) {
    return {
      ok: false,
      error: "Combined attachments exceed the 10 MB total limit.",
    };
  }

  return { ok: true };
}

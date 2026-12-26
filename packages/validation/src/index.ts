import { z } from "zod";

const SAFE_URL_SCHEMA = z
  .string()
  .trim()
  .max(500)
  .refine(
    (val) =>
      val === "" ||
      val.startsWith("/") ||
      val.startsWith("https://") ||
      val.startsWith("http://"),
    "URL must start with https://, http://, or /",
  );

const SAFE_ASSET_REF_SCHEMA = z
  .string()
  .trim()
  .max(500)
  .refine(
    (val) =>
      val === "" ||
      (!val.includes("..") &&
        !/^\s*(javascript|data|vbscript):/i.test(val) &&
        (val.startsWith("/") ||
          val.startsWith("public/") ||
          val.startsWith("private/") ||
          val.startsWith("https://") ||
          val.startsWith("http://"))),
    "Invalid asset path or URL.",
  );

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const contactSubmissionSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Please enter at least 2 characters for your name.")
    .max(100, "Name must be 100 characters or fewer."),
  email: z
    .string()
    .trim()
    .email("Please provide a valid email address.")
    .max(160, "Email address is too long."),
  subject: z
    .string()
    .trim()
    .min(3, "Subject must be at least 3 characters.")
    .max(150, "Subject must be 150 characters or fewer."),
  message: z
    .string()
    .trim()
    .min(10, "Please share at least 10 characters in your message.")
    .max(3000, "Message must be 3,000 characters or fewer."),
  idempotencyKey: z
    .string()
    .trim()
    .min(8)
    .max(100)
    .regex(/^[a-zA-Z0-9_-]+$/, "Invalid idempotency key.")
    .optional(),
  website: z
    .string()
    .max(0, "Spam check failed.")
    .optional()
    .default(""),
});

export type ContactSubmissionInput = z.infer<typeof contactSubmissionSchema>;

export const storageUploadRequestSchema = z.object({
  bucket: z.enum([
    "profile-assets",
    "project-assets",
    "certificate-assets",
    "resume-assets",
    "portfolio-assets",
    "admin-uploads",
  ]),
  fileName: z
    .string()
    .trim()
    .min(1)
    .max(180)
    .regex(/^[a-zA-Z0-9._-]+$/, "Invalid filename characters."),
  contentType: z.enum([
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/svg+xml",
    "application/pdf",
  ]),
  fileSizeBytes: z.number().int().positive().max(10 * 1024 * 1024),
});

export type StorageUploadRequestInput = z.infer<
  typeof storageUploadRequestSchema
>;

export const adminLoginSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "Enter your administrator username.")
    .max(64)
    .regex(/^[a-zA-Z0-9.@_-]+$/, "Invalid username format."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128, "Password exceeds maximum length."),
  rememberMe: z.boolean().optional().default(false),
});

export type AdminLoginInput = z.infer<typeof adminLoginSchema>;

export const roleExternalLinkSchema = z.object({
  id: z.string().trim().min(1).max(80),
  type: z.enum(["figma", "github", "pdf", "external-link"]),
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().max(240).optional().default(""),
  url: SAFE_URL_SCHEMA.refine((v) => v.length > 0, "Link URL is required."),
  meta: z.string().trim().max(80).optional(),
});

export const roleUpsertSchema = z.object({
  id: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(SLUG_REGEX, "Slug must be lowercase letters, numbers, and hyphens."),
  title: z.string().trim().min(2).max(100),
  shortTitle: z.string().trim().min(2).max(80),
  tagline: z.string().trim().max(160).optional().default(""),
  icon: z.enum(["palette", "code", "laptop", "cpu"]).default("code"),
  imageUrl: SAFE_ASSET_REF_SCHEMA.nullable().optional(),
  overview: z.string().trim().min(10).max(1200),
  isPublished: z.boolean().default(true),
  displayOrder: z.number().int().min(0).max(999).default(0),
  skills: z.array(z.string().trim().min(1).max(60)).max(30).default([]),
  assignedTechnologyIds: z.array(z.string().trim().min(1).max(80)).max(40).default([]),
  assignedProjectIds: z.array(z.string().trim().min(1).max(80)).max(40).default([]),
  assignedCertificateIds: z.array(z.string().trim().min(1).max(80)).max(40).default([]),
  externalLinks: z.array(roleExternalLinkSchema).max(20).default([]),
});

export type RoleUpsertInput = z.infer<typeof roleUpsertSchema>;

export const projectMediaItemSchema = z.object({
  id: z.string().trim().min(1).max(80),
  url: SAFE_URL_SCHEMA.refine((v) => v.length > 0, "Media URL is required."),
  caption: z.string().trim().max(180).nullable().optional(),
  mediaType: z
    .enum(["thumbnail", "screenshot", "diagram", "document", "case_study", "presentation"])
    .default("screenshot"),
  sortOrder: z.number().int().min(0).max(999).default(0),
});

export const projectUpsertSchema = z.object({
  id: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(SLUG_REGEX, "Slug must be lowercase letters, numbers, and hyphens."),
  title: z.string().trim().min(2).max(140),
  shortTitle: z.string().trim().min(1).max(80).optional(),
  subtitle: z.string().trim().max(160).optional(),
  category: z.string().trim().min(2).max(120),
  shortDescription: z.string().trim().min(6).max(220),
  description: z.string().trim().min(10).max(4000),
  featured: z.boolean().default(false),
  isPublished: z.boolean().default(true),
  displayOrder: z.number().int().min(0).max(999).default(0),
  technologies: z.array(z.string().trim().min(1).max(60)).max(25).default([]),
  skills: z.array(z.string().trim().min(1).max(60)).max(25).default([]),
  verifiedHighlights: z.array(z.string().trim().min(2).max(240)).max(12).default([]),
  documentationSummary: z.string().trim().max(1000).optional().default(""),
  screenshots: z.array(SAFE_URL_SCHEMA).max(12).default([]),
  media: z.array(projectMediaItemSchema).max(16).optional(),
  githubUrl: SAFE_URL_SCHEMA.nullable().optional(),
  liveUrl: SAFE_URL_SCHEMA.nullable().optional(),
  documentationUrl: SAFE_URL_SCHEMA.nullable().optional(),
  caseStudyUrl: SAFE_URL_SCHEMA.nullable().optional(),
  relatedRoleIds: z.array(z.string().trim().min(1).max(80)).max(20).default([]),
  visualTheme: z
    .enum([
      "unverse",
      "edgefnf",
      "smartinsight",
      "taskflow",
      "memory-hunt",
      "job-portal",
      "custom",
    ])
    .default("custom"),
});

export type ProjectUpsertInput = z.infer<typeof projectUpsertSchema>;

export const certificateUpsertSchema = z.object({
  id: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(SLUG_REGEX, "Slug must be lowercase letters, numbers, and hyphens."),
  name: z.string().trim().min(2).max(160),
  issuer: z.string().trim().min(2).max(120),
  logoKey: z.string().trim().min(2).max(40).default("generic"),
  issueDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format.")
    .nullable()
    .optional(),
  credentialId: z.string().trim().max(120).nullable().optional(),
  verifyUrl: SAFE_URL_SCHEMA.nullable().optional(),
  previewImageUrl: SAFE_ASSET_REF_SCHEMA.nullable().optional(),
  pdfPath: SAFE_ASSET_REF_SCHEMA.nullable().optional(),
  focusTag: z.string().trim().max(240).optional().default(""),
  isPublished: z.boolean().default(true),
  displayOrder: z.number().int().min(0).max(999).default(0),
  relatedRoleIds: z.array(z.string().trim().min(1).max(80)).max(20).default([]),
});

export type CertificateUpsertInput = z.infer<typeof certificateUpsertSchema>;

export const technologyUpsertSchema = z.object({
  id: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .regex(SLUG_REGEX, "Slug must be lowercase letters, numbers, and hyphens."),
  categoryId: z.enum([
    "frontend",
    "backend",
    "database",
    "ai-ml",
    "cloud-tools",
    "design",
  ]),
  name: z.string().trim().min(1).max(80),
  iconKey: z.string().trim().min(1).max(80),
  logoUrl: SAFE_URL_SCHEMA.nullable().optional(),
  brandColor: z.string().trim().max(24).nullable().optional(),
  docsUrl: SAFE_URL_SCHEMA.nullable().optional(),
  displayOrder: z.number().int().min(0).max(999).default(0),
  isPublished: z.boolean().default(true),
  relatedRoleIds: z.array(z.string().trim().min(1).max(80)).max(20).default([]),
});

export type TechnologyUpsertInput = z.infer<typeof technologyUpsertSchema>;

export const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  headlineTitles: z.array(z.string().trim().min(2).max(60)).min(1).max(6),
  shortIntro: z.string().trim().min(2).max(200),
  heroDescription: z.string().trim().min(10).max(600),
  portraitUrl: SAFE_URL_SCHEMA.nullable().optional(),
  degree: z.string().trim().min(2).max(140),
  college: z.string().trim().min(2).max(180),
  universityStatus: z.string().trim().max(120).default("Autonomous, JNTUK"),
  cgpa: z.string().trim().min(1).max(20),
  locationLabel: z.string().trim().min(2).max(120),
  interests: z.array(z.string().trim().min(2).max(60)).max(15).default([]),
});

export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;

export const resumeUpdateSchema = z.object({
  resumeUrl: SAFE_URL_SCHEMA.refine((v) => v.length > 0, "Resume URL is required."),
  fileName: z.string().trim().min(3).max(160),
});

export type ResumeUpdateInput = z.infer<typeof resumeUpdateSchema>;

export const messageStatusUpdateSchema = z.object({
  status: z.enum(["new", "read", "replied", "archived"]),
});

export const siteSettingsUpdateSchema = z.object({
  siteTitle: z.string().trim().min(2).max(160),
  ownerName: z.string().trim().min(2).max(120),
  tagline: z.string().trim().min(2).max(200).optional(),
  email: z.string().trim().email("Valid email address required.").max(160),
  seoTitle: z.string().trim().min(2).max(160),
  seoDescription: z.string().trim().min(10).max(320),
  ogImageUrl: SAFE_URL_SCHEMA.nullable().optional(),
  defaultTheme: z.enum(["dark", "light"]),
  publicSections: z.object({
    roles: z.boolean(),
    techStack: z.boolean(),
    projects: z.boolean(),
    certificates: z.boolean(),
    contact: z.boolean(),
    resume: z.boolean(),
  }),
  socialLinks: z
    .array(
      z.object({
        id: z.enum([
          "instagram",
          "linkedin",
          "github",
          "discord",
          "x",
          "behance",
        ]),
        label: z.string().trim().min(2).max(60),
        subtitle: z.string().trim().max(120).optional(),
        handle: z.string().trim().max(120).nullable().optional(),
        url: SAFE_URL_SCHEMA.nullable().optional(),
        isPublished: z.boolean().default(true),
      }),
    )
    .max(8),
});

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
      !(CONTACT_ATTACHMENT_LIMITS.allowedExtensions as readonly string[]).includes(ext)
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

export type SiteSettingsUpdateInput = z.infer<typeof siteSettingsUpdateSchema>;

export function validateContactSubmission(payload: unknown): {
  success: boolean;
  data?: ContactSubmissionInput;
  fieldErrors?: Record<string, string>;
  error?: string;
} {
  const parsed = contactSubmissionSchema.safeParse(payload);
  if (parsed.success) {
    return { success: true, data: parsed.data };
  }

  const fieldErrors: Record<string, string> = {};
  for (const issue of parsed.error.issues) {
    const key = issue.path[0];
    if (typeof key === "string" && !fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }

  return {
    success: false,
    fieldErrors,
    error: parsed.error.issues[0]?.message ?? "Invalid submission payload.",
  };
}

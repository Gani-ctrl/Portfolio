import { z } from "zod";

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
    "application/pdf",
  ]),
  fileSizeBytes: z.number().int().positive().max(10 * 1024 * 1024),
});

export type StorageUploadRequestInput = z.infer<
  typeof storageUploadRequestSchema
>;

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

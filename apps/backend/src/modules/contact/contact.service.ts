import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type {
  ContactAttachmentDto,
  ContactChannelResult,
  ContactSubmissionResponse,
  NotificationChannelStatus,
  SubmissionLifecycleStatus,
} from "@portfolio/shared-types";
import {
  CONTACT_ATTACHMENT_LIMITS,
  validateContactSubmission,
} from "@portfolio/validation";
import type { BackendEnv } from "../../config/env.js";
import {
  canUseDevLocalFallback,
  getSupabaseAdminClient,
  getSupabaseAnonClient,
} from "../../database/supabaseAdmin.js";
import { HttpError } from "../../middleware/errorHandler.js";
import {
  addDevContactMessage,
  updateDevContactMessageDelivery,
} from "../../services/devCmsStore.js";
import { validateContactAttachmentBinary } from "../../utils/fileValidation.js";
import {
  sendResendEmailNotification,
  type EmailAttachmentInput,
  type EmailNotificationPayload,
} from "./emailNotification.service.js";

export interface IncomingContactFile {
  originalname: string;
  mimetype?: string;
  size: number;
  buffer: Buffer;
}

export interface StoredContactMessage {
  id: string;
  senderName: string;
  senderEmail: string;
  subject: string;
  message: string;
  status: "new";
  submissionStatus: SubmissionLifecycleStatus;
  emailStatus: NotificationChannelStatus;
  emailProviderId?: string | null;
  emailError?: string | null;
  attachments?: ContactAttachmentDto[];
  idempotencyKey?: string | null;
  createdAt: string;
}

export type ContactEmailSender = (
  env: BackendEnv,
  payload: EmailNotificationPayload,
) => Promise<ContactChannelResult>;

const DEFAULT_EMAIL_SENDER: ContactEmailSender = (env, payload) =>
  sendResendEmailNotification(env, payload);

// Bounded local memory fallback used when SUPABASE_SERVICE_ROLE_KEY is absent.
const devMessageBuffer: StoredContactMessage[] = [];

function hashIpAddress(rawIp: string): string {
  return crypto.createHash("sha256").update(rawIp).digest("hex");
}

function toEmailResult(
  status: NotificationChannelStatus,
  messageId?: string | null,
  error?: string | null,
): ContactChannelResult {
  const safeStatus = status === "pending" ? "failed" : status;
  return {
    status: safeStatus,
    provider: "resend",
    messageId: messageId ?? null,
    error: error ?? null,
  };
}

function computeSubmissionStatus(
  emailRes: ContactChannelResult,
): SubmissionLifecycleStatus {
  return emailRes.status === "sent" ? "completed" : "failed";
}

function sanitizePublicEmailDelivery(
  emailRes: ContactChannelResult,
): ContactChannelResult {
  // Never leak provider HTTP messages, configuration variable names, or internal reasons to visitors.
  return {
    status: emailRes.status,
    provider: emailRes.provider,
    messageId: emailRes.messageId ?? null,
    error: null,
  };
}

function sanitizePublicAttachments(
  items: ContactAttachmentDto[],
): ContactAttachmentDto[] {
  return items.map((item) => ({
    id: item.id,
    fileName: item.fileName,
    mimeType: item.mimeType,
    sizeBytes: item.sizeBytes,
    storageBucket: null,
    storagePath: null,
  }));
}

function parseStoredAttachments(raw: unknown): ContactAttachmentDto[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((entry): entry is Record<string, unknown> => Boolean(entry && typeof entry === "object"))
    .map((entry, idx) => ({
      id: typeof entry.id === "string" ? entry.id : `att-${idx}`,
      fileName: typeof entry.fileName === "string" ? entry.fileName : "attachment",
      mimeType: typeof entry.mimeType === "string" ? entry.mimeType : "application/octet-stream",
      sizeBytes: typeof entry.sizeBytes === "number" ? entry.sizeBytes : 0,
      storageBucket: entry.storageBucket === "admin-uploads" ? "admin-uploads" : null,
      storagePath: typeof entry.storagePath === "string" ? entry.storagePath : null,
    }));
}

function normalizeOutcome(
  id: string,
  persisted: "supabase" | "memory-dev",
  emailRes: ContactChannelResult,
  idempotentReplay: boolean,
  attachments: ContactAttachmentDto[] = [],
): ContactSubmissionResponse {
  const submissionStatus = computeSubmissionStatus(emailRes);
  const publicEmailDelivery = sanitizePublicEmailDelivery(emailRes);
  const publicAttachments = sanitizePublicAttachments(attachments);

  if (emailRes.status === "sent") {
    return {
      ok: true,
      id,
      idempotentReplay,
      persisted,
      submissionStatus,
      message: "Message received and email notification sent.",
      emailDelivery: publicEmailDelivery,
      ...(publicAttachments.length > 0 ? { attachments: publicAttachments } : {}),
    };
  }

  if (emailRes.status === "unconfigured") {
    throw new HttpError(
      503,
      "Your message has been received, but email delivery is currently unavailable. Please try again shortly or email tirumalaganeshd@gmail.com directly.",
      undefined,
      { id, persisted, submissionStatus, emailDelivery: publicEmailDelivery },
    );
  }

  throw new HttpError(
    502,
    "Your message was saved safely, but email delivery failed. Use Safe Retry to attempt delivery again without duplicate submissions.",
    undefined,
    { id, persisted, submissionStatus, emailDelivery: publicEmailDelivery },
  );
}

interface PreparedAttachment {
  id: string;
  fileName: string;
  safeBaseName: string;
  extension: string;
  mimeType: string;
  sizeBytes: number;
  buffer: Buffer;
}

function validateAndPrepareAttachments(
  files: IncomingContactFile[] | undefined,
): PreparedAttachment[] {
  if (!files || files.length === 0) return [];
  if (files.length > CONTACT_ATTACHMENT_LIMITS.maxFiles) {
    throw new HttpError(
      400,
      `You can attach up to ${CONTACT_ATTACHMENT_LIMITS.maxFiles} files per message.`,
    );
  }

  let totalBytes = 0;
  const prepared: PreparedAttachment[] = [];

  for (const file of files) {
    totalBytes += file.buffer.length;
    if (totalBytes > CONTACT_ATTACHMENT_LIMITS.maxTotalBytes) {
      throw new HttpError(
        400,
        "Combined attachments exceed the 10 MB total limit.",
      );
    }

    const check = validateContactAttachmentBinary(
      file.buffer,
      file.originalname,
    );
    if (!check.ok) {
      throw new HttpError(400, check.error);
    }

    prepared.push({
      id: `att_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`,
      fileName: path.basename(file.originalname) || `${check.file.safeBaseName}${check.file.extension}`,
      safeBaseName: check.file.safeBaseName,
      extension: check.file.extension,
      mimeType: check.file.mimeType,
      sizeBytes: check.file.sizeBytes,
      buffer: check.file.buffer,
    });
  }

  return prepared;
}

async function persistPreparedAttachments(
  env: BackendEnv,
  recordId: string,
  prepared: PreparedAttachment[],
  supabaseAdmin: ReturnType<typeof getSupabaseAdminClient>,
): Promise<ContactAttachmentDto[]> {
  if (prepared.length === 0) return [];

  const stored: ContactAttachmentDto[] = [];
  for (const item of prepared) {
    const objectPath = `private/contact/${recordId}/${Date.now()}-${item.safeBaseName}${item.extension}`;

    if (supabaseAdmin) {
      const up = await supabaseAdmin.storage
        .from("admin-uploads")
        .upload(objectPath, item.buffer, {
          contentType: item.mimeType,
          upsert: false,
        });
      if (up.error) {
        throw new HttpError(
          502,
          "Failed to securely store uploaded attachment.",
        );
      }
      stored.push({
        id: item.id,
        fileName: item.fileName,
        mimeType: item.mimeType,
        sizeBytes: item.sizeBytes,
        storageBucket: "admin-uploads",
        storagePath: objectPath,
      });
    } else if (canUseDevLocalFallback(env)) {
      const devRoot = env.devDataFile
        ? path.join(path.dirname(env.devDataFile), "uploads")
        : path.resolve(process.cwd(), ".data/uploads");
      const destPath = path.resolve(devRoot, "admin-uploads", objectPath);
      fs.mkdirSync(path.dirname(destPath), { recursive: true });
      fs.writeFileSync(destPath, item.buffer);
      stored.push({
        id: item.id,
        fileName: item.fileName,
        mimeType: item.mimeType,
        sizeBytes: item.sizeBytes,
        storageBucket: "admin-uploads",
        storagePath: objectPath,
      });
    } else {
      stored.push({
        id: item.id,
        fileName: item.fileName,
        mimeType: item.mimeType,
        sizeBytes: item.sizeBytes,
        storageBucket: null,
        storagePath: null,
      });
    }
  }

  return stored;
}

export async function submitContactMessage(
  env: BackendEnv,
  payload: unknown,
  meta: {
    clientIp: string;
    userAgent?: string;
    headerIdempotencyKey?: string;
    files?: IncomingContactFile[];
  },
  sendEmail: ContactEmailSender = DEFAULT_EMAIL_SENDER,
): Promise<ContactSubmissionResponse> {
  const rawBody =
    payload && typeof payload === "object"
      ? (payload as Record<string, unknown>)
      : {};
  const mergedPayload = {
    ...rawBody,
    ...(typeof rawBody.idempotencyKey !== "string" && meta.headerIdempotencyKey
      ? { idempotencyKey: meta.headerIdempotencyKey }
      : {}),
  };

  const validation = validateContactSubmission(mergedPayload);
  if (!validation.success || !validation.data) {
    throw new HttpError(
      400,
      validation.error ?? "Invalid contact form input.",
      validation.fieldErrors,
    );
  }

  const preparedAttachments = validateAndPrepareAttachments(meta.files);
  const emailAttachments: EmailAttachmentInput[] = preparedAttachments.map(
    (item) => ({
      filename: item.fileName,
      mimeType: item.mimeType,
      sizeBytes: item.sizeBytes,
      buffer: item.buffer,
    }),
  );

  const { name, email, subject, message, idempotencyKey } = validation.data;
  const supabaseAdmin = getSupabaseAdminClient(env);
  const supabaseAnon = supabaseAdmin ? null : getSupabaseAnonClient(env);

  // 1. Deduplicate retries via idempotency_key so retries never send duplicate emails
  if (supabaseAdmin && idempotencyKey) {
    const existingRes = await supabaseAdmin
      .from("contact_messages")
      .select("id,email_status,email_provider_id,email_error,attachments,created_at")
      .eq("idempotency_key", idempotencyKey)
      .maybeSingle();

    if (existingRes.data) {
      const existing = existingRes.data;
      const existingAtts = parseStoredAttachments(existing.attachments);
      if (existing.email_status === "sent") {
        return normalizeOutcome(
          existing.id,
          "supabase",
          toEmailResult(
            existing.email_status,
            existing.email_provider_id,
            existing.email_error,
          ),
          true,
          existingAtts,
        );
      }

      const receivedAtIso = existing.created_at ?? new Date().toISOString();
      const retryEmail = await sendEmail(env, {
        name,
        email,
        subject,
        message,
        receivedAtIso,
        idempotencyKey,
        attachments: emailAttachments.length > 0 ? emailAttachments : undefined,
      });

      const nextStatus = computeSubmissionStatus(retryEmail);
      await supabaseAdmin
        .from("contact_messages")
        .update({
          submission_status: nextStatus,
          email_status: retryEmail.status,
          email_provider_id: retryEmail.messageId ?? null,
          email_error: retryEmail.error ?? null,
        })
        .eq("id", existing.id);

      return normalizeOutcome(existing.id, "supabase", retryEmail, true, existingAtts);
    }
  } else if (!supabaseAdmin && idempotencyKey) {
    const existingLocal = devMessageBuffer.find(
      (item) => item.idempotencyKey === idempotencyKey,
    );
    if (existingLocal) {
      if (existingLocal.emailStatus === "sent") {
        return normalizeOutcome(
          existingLocal.id,
          supabaseAnon ? "supabase" : "memory-dev",
          toEmailResult(
            existingLocal.emailStatus,
            existingLocal.emailProviderId,
            existingLocal.emailError,
          ),
          true,
          existingLocal.attachments ?? [],
        );
      }

      const retryEmail = await sendEmail(env, {
        name,
        email,
        subject,
        message,
        receivedAtIso: existingLocal.createdAt,
        idempotencyKey,
        attachments: emailAttachments.length > 0 ? emailAttachments : undefined,
      });

      existingLocal.emailStatus = retryEmail.status;
      existingLocal.emailProviderId = retryEmail.messageId ?? null;
      existingLocal.emailError = retryEmail.error ?? null;
      existingLocal.submissionStatus = computeSubmissionStatus(retryEmail);
      updateDevContactMessageDelivery(env, existingLocal.id, {
        submissionStatus: existingLocal.submissionStatus,
        emailStatus: retryEmail.status,
        emailProviderId: retryEmail.messageId ?? null,
        emailError: retryEmail.error ?? null,
      });

      return normalizeOutcome(
        existingLocal.id,
        supabaseAnon ? "supabase" : "memory-dev",
        retryEmail,
        true,
        existingLocal.attachments ?? [],
      );
    }
  }

  // 2. Store validated attachments & contact submission before attempting email delivery
  const createdAt = new Date().toISOString();
  let recordId = crypto.randomUUID();
  let persistedMode: "supabase" | "memory-dev" = "memory-dev";
  const storedAttachments = await persistPreparedAttachments(
    env,
    recordId,
    preparedAttachments,
    supabaseAdmin,
  );

  if (supabaseAdmin) {
    const insertRes = await supabaseAdmin
      .from("contact_messages")
      .insert({
        id: recordId,
        sender_name: name,
        sender_email: email,
        subject,
        message,
        attachments: storedAttachments,
        status: "new",
        submission_status: "received",
        email_status: "pending",
        idempotency_key: idempotencyKey ?? null,
        source_ip_hash: hashIpAddress(meta.clientIp),
        user_agent: (meta.userAgent ?? "").slice(0, 300) || null,
      })
      .select("id")
      .single();

    if (insertRes.error || !insertRes.data) {
      if (env.nodeEnv !== "test") {
        console.error(
          `[contact/db] Supabase admin insert failed: ${insertRes.error?.message ?? "unknown error"}`,
        );
      }
      throw new HttpError(
        502,
        "Unable to store your message in the database right now. Please try again or email tirumalaganeshd@gmail.com directly.",
      );
    }
    recordId = insertRes.data.id;
    persistedMode = "supabase";
  } else if (supabaseAnon) {
    const anonInsertRes = await supabaseAnon.from("contact_messages").insert({
      sender_name: name,
      sender_email: email,
      subject,
      message,
      attachments: storedAttachments,
      status: "new",
      submission_status: "received",
      email_status: "pending",
      idempotency_key: idempotencyKey ?? null,
      source_ip_hash: hashIpAddress(meta.clientIp),
      user_agent: (meta.userAgent ?? "").slice(0, 300) || null,
    });

    if (!anonInsertRes.error) {
      persistedMode = "supabase";
    } else if (env.nodeEnv !== "test") {
      console.warn(
        `[contact/db] Supabase anon insert skipped (${anonInsertRes.error.message}); recording in memory fallback.`,
      );
    }
  }

  // 3. Dispatch Resend email notification (including verified attachments)
  let emailResult: ContactChannelResult;
  try {
    emailResult = await sendEmail(env, {
      name,
      email,
      subject,
      message,
      receivedAtIso: createdAt,
      idempotencyKey,
      attachments: emailAttachments.length > 0 ? emailAttachments : undefined,
    });
  } catch {
    emailResult = {
      status: "failed",
      provider: "resend",
      messageId: null,
      error: "Unexpected error in email notification worker.",
    };
  }

  const finalSubmissionStatus = computeSubmissionStatus(emailResult);

  if (supabaseAdmin) {
    await supabaseAdmin
      .from("contact_messages")
      .update({
        submission_status: finalSubmissionStatus,
        email_status: emailResult.status,
        email_provider_id: emailResult.messageId ?? null,
        email_error: emailResult.error ?? null,
      })
      .eq("id", recordId);

    return normalizeOutcome(
      recordId,
      "supabase",
      emailResult,
      false,
      storedAttachments,
    );
  }

  devMessageBuffer.unshift({
    id: recordId,
    senderName: name,
    senderEmail: email,
    subject,
    message,
    status: "new",
    submissionStatus: finalSubmissionStatus,
    emailStatus: emailResult.status,
    emailProviderId: emailResult.messageId ?? null,
    emailError: emailResult.error ?? null,
    attachments: storedAttachments,
    idempotencyKey: idempotencyKey ?? null,
    createdAt,
  });
  if (devMessageBuffer.length > 100) {
    devMessageBuffer.length = 100;
  }

  addDevContactMessage(env, {
    id: recordId,
    senderName: name,
    senderEmail: email,
    subject,
    message,
    submissionStatus: finalSubmissionStatus,
    emailStatus: emailResult.status,
    emailProviderId: emailResult.messageId ?? null,
    emailError: emailResult.error ?? null,
    attachments: storedAttachments,
    createdAt,
  });

  return normalizeOutcome(
    recordId,
    persistedMode,
    emailResult,
    false,
    storedAttachments,
  );
}

export async function listContactMessagesAdmin(env: BackendEnv): Promise<{
  messages: StoredContactMessage[];
  source: "supabase" | "memory-dev";
}> {
  const supabase = getSupabaseAdminClient(env);
  if (!supabase) {
    return {
      messages: [...devMessageBuffer],
      source: "memory-dev",
    };
  }

  const { data, error } = await supabase
    .from("contact_messages")
    .select(
      "id,sender_name,sender_email,subject,message,status,submission_status,email_status,email_provider_id,email_error,attachments,idempotency_key,created_at",
    )
    .order("created_at", { ascending: false })
    .limit(50);

  if (error || !data) {
    throw new HttpError(502, "Failed to query contact inbox from Supabase.");
  }

  return {
    messages: data.map((row) => ({
      id: row.id,
      senderName: row.sender_name,
      senderEmail: row.sender_email,
      subject: row.subject,
      message: row.message,
      status: "new",
      submissionStatus:
        (row.submission_status as SubmissionLifecycleStatus) ?? "received",
      emailStatus: (row.email_status as NotificationChannelStatus) ?? "pending",
      emailProviderId: row.email_provider_id ?? null,
      emailError: row.email_error ?? null,
      attachments: parseStoredAttachments(row.attachments),
      idempotencyKey: row.idempotency_key ?? null,
      createdAt: row.created_at,
    })),
    source: "supabase",
  };
}

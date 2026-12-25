import crypto from "node:crypto";
import type {
  ContactChannelResult,
  ContactSubmissionResponse,
  NotificationChannelStatus,
} from "@portfolio/shared-types";
import { validateContactSubmission } from "@portfolio/validation";
import type { BackendEnv } from "../../config/env.js";
import { getSupabaseAdminClient } from "../../database/supabaseAdmin.js";
import { HttpError } from "../../middleware/errorHandler.js";
import {
  sendResendEmailNotification,
  type EmailNotificationPayload,
} from "./emailNotification.service.js";
import {
  sendMetaWhatsAppNotification,
  type WhatsAppNotificationPayload,
} from "./whatsappNotification.service.js";

export interface StoredContactMessage {
  id: string;
  senderName: string;
  senderEmail: string;
  subject: string;
  message: string;
  status: "new";
  emailStatus: NotificationChannelStatus;
  emailProviderId?: string | null;
  emailError?: string | null;
  whatsappStatus: NotificationChannelStatus;
  whatsappMessageId?: string | null;
  whatsappError?: string | null;
  idempotencyKey?: string | null;
  createdAt: string;
}

export interface NotificationSenders {
  sendEmail: (
    env: BackendEnv,
    payload: EmailNotificationPayload,
  ) => Promise<ContactChannelResult>;
  sendWhatsApp: (
    env: BackendEnv,
    payload: WhatsAppNotificationPayload,
  ) => Promise<ContactChannelResult>;
}

const DEFAULT_SENDERS: NotificationSenders = {
  sendEmail: (env, payload) => sendResendEmailNotification(env, payload),
  sendWhatsApp: (env, payload) => sendMetaWhatsAppNotification(env, payload),
};

// Bounded local memory store used when Supabase environment variables are absent.
const devMessageBuffer: StoredContactMessage[] = [];

function hashIpAddress(rawIp: string): string {
  return crypto.createHash("sha256").update(rawIp).digest("hex");
}

function toChannelResult(
  provider: "resend" | "whatsapp_cloud",
  status: NotificationChannelStatus,
  messageId?: string | null,
  error?: string | null,
): ContactChannelResult {
  const safeStatus = status === "pending" ? "failed" : status;
  return {
    status: safeStatus,
    provider,
    messageId: messageId ?? null,
    error: error ?? null,
  };
}

function normalizeOutcome(
  id: string,
  persisted: "supabase" | "memory-dev",
  emailRes: ContactChannelResult,
  whatsappRes: ContactChannelResult,
  idempotentReplay: boolean,
): ContactSubmissionResponse {
  const channels = {
    email: emailRes,
    whatsapp: whatsappRes,
  };

  if (emailRes.status === "sent" || whatsappRes.status === "sent") {
    return {
      ok: true,
      id,
      idempotentReplay,
      persisted,
      message: "Your message has been submitted successfully. Thank you for reaching out.",
      channels,
    };
  }

  if (
    emailRes.status === "unconfigured" &&
    whatsappRes.status === "unconfigured"
  ) {
    throw new HttpError(
      503,
      "Your message was saved, but live Email (Resend) and WhatsApp Cloud notifications are not configured yet on the backend. Please configure provider credentials in .env or email tirumalaganeshd@gmail.com directly.",
      undefined,
      { id, persisted, channels },
    );
  }

  throw new HttpError(
    502,
    "Your message was stored safely, but notification delivery failed across active providers. Please click retry to re-attempt delivery safely.",
    undefined,
    { id, persisted, channels },
  );
}

export async function submitContactMessage(
  env: BackendEnv,
  payload: unknown,
  meta: { clientIp: string; userAgent?: string; headerIdempotencyKey?: string },
  senders: NotificationSenders = DEFAULT_SENDERS,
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

  const { name, email, subject, message, idempotencyKey } = validation.data;
  const supabase = getSupabaseAdminClient(env);

  // 1. Check idempotency record first to avoid duplicate emails/WhatsApp messages on retry
  if (supabase && idempotencyKey) {
    const existingRes = await supabase
      .from("contact_messages")
      .select(
        "id,email_status,email_provider_id,email_error,whatsapp_status,whatsapp_message_id,whatsapp_error,created_at",
      )
      .eq("idempotency_key", idempotencyKey)
      .maybeSingle();

    if (existingRes.data) {
      const existing = existingRes.data;
      const emailDone = existing.email_status === "sent";
      const whatsappDone = existing.whatsapp_status === "sent";

      if (emailDone && whatsappDone) {
        return normalizeOutcome(
          existing.id,
          "supabase",
          toChannelResult(
            "resend",
            existing.email_status,
            existing.email_provider_id,
            existing.email_error,
          ),
          toChannelResult(
            "whatsapp_cloud",
            existing.whatsapp_status,
            existing.whatsapp_message_id,
            existing.whatsapp_error,
          ),
          true,
        );
      }

      const receivedAtIso = existing.created_at ?? new Date().toISOString();
      const [retryEmail, retryWhatsApp] = await Promise.all([
        emailDone
          ? Promise.resolve(
              toChannelResult(
                "resend",
                existing.email_status,
                existing.email_provider_id,
                existing.email_error,
              ),
            )
          : senders.sendEmail(env, {
              name,
              email,
              subject,
              message,
              receivedAtIso,
              idempotencyKey,
            }),
        whatsappDone
          ? Promise.resolve(
              toChannelResult(
                "whatsapp_cloud",
                existing.whatsapp_status,
                existing.whatsapp_message_id,
                existing.whatsapp_error,
              ),
            )
          : senders.sendWhatsApp(env, {
              name,
              email,
              subject,
              message,
              receivedAtIso,
            }),
      ]);

      await supabase
        .from("contact_messages")
        .update({
          email_status: retryEmail.status,
          email_provider_id: retryEmail.messageId ?? null,
          email_error: retryEmail.error ?? null,
          whatsapp_status: retryWhatsApp.status,
          whatsapp_message_id: retryWhatsApp.messageId ?? null,
          whatsapp_error: retryWhatsApp.error ?? null,
        })
        .eq("id", existing.id);

      return normalizeOutcome(
        existing.id,
        "supabase",
        retryEmail,
        retryWhatsApp,
        true,
      );
    }
  } else if (!supabase && idempotencyKey) {
    const existingLocal = devMessageBuffer.find(
      (item) => item.idempotencyKey === idempotencyKey,
    );
    if (existingLocal) {
      const emailDone = existingLocal.emailStatus === "sent";
      const whatsappDone = existingLocal.whatsappStatus === "sent";

      if (emailDone && whatsappDone) {
        return normalizeOutcome(
          existingLocal.id,
          "memory-dev",
          toChannelResult(
            "resend",
            existingLocal.emailStatus,
            existingLocal.emailProviderId,
            existingLocal.emailError,
          ),
          toChannelResult(
            "whatsapp_cloud",
            existingLocal.whatsappStatus,
            existingLocal.whatsappMessageId,
            existingLocal.whatsappError,
          ),
          true,
        );
      }

      const [retryEmail, retryWhatsApp] = await Promise.all([
        emailDone
          ? Promise.resolve(
              toChannelResult(
                "resend",
                existingLocal.emailStatus,
                existingLocal.emailProviderId,
                existingLocal.emailError,
              ),
            )
          : senders.sendEmail(env, {
              name,
              email,
              subject,
              message,
              receivedAtIso: existingLocal.createdAt,
              idempotencyKey,
            }),
        whatsappDone
          ? Promise.resolve(
              toChannelResult(
                "whatsapp_cloud",
                existingLocal.whatsappStatus,
                existingLocal.whatsappMessageId,
                existingLocal.whatsappError,
              ),
            )
          : senders.sendWhatsApp(env, {
              name,
              email,
              subject,
              message,
              receivedAtIso: existingLocal.createdAt,
            }),
      ]);

      existingLocal.emailStatus = retryEmail.status;
      existingLocal.emailProviderId = retryEmail.messageId ?? null;
      existingLocal.emailError = retryEmail.error ?? null;
      existingLocal.whatsappStatus = retryWhatsApp.status;
      existingLocal.whatsappMessageId = retryWhatsApp.messageId ?? null;
      existingLocal.whatsappError = retryWhatsApp.error ?? null;

      return normalizeOutcome(
        existingLocal.id,
        "memory-dev",
        retryEmail,
        retryWhatsApp,
        true,
      );
    }
  }

  // 2. Persist initial message record first, then run both channels independently
  const createdAt = new Date().toISOString();
  let recordId = crypto.randomUUID();

  if (supabase) {
    const insertRes = await supabase
      .from("contact_messages")
      .insert({
        sender_name: name,
        sender_email: email,
        subject,
        message,
        status: "new",
        email_status: "pending",
        whatsapp_status: "pending",
        idempotency_key: idempotencyKey ?? null,
        source_ip_hash: hashIpAddress(meta.clientIp),
        user_agent: (meta.userAgent ?? "").slice(0, 300) || null,
      })
      .select("id")
      .single();

    if (insertRes.error || !insertRes.data) {
      throw new HttpError(
        502,
        "Unable to store your message right now. Please try again or email tirumalaganeshd@gmail.com directly.",
      );
    }
    recordId = insertRes.data.id;
  }

  const [emailSettled, whatsappSettled] = await Promise.allSettled([
    senders.sendEmail(env, {
      name,
      email,
      subject,
      message,
      receivedAtIso: createdAt,
      idempotencyKey,
    }),
    senders.sendWhatsApp(env, {
      name,
      email,
      subject,
      message,
      receivedAtIso: createdAt,
    }),
  ]);

  const emailResult: ContactChannelResult =
    emailSettled.status === "fulfilled"
      ? emailSettled.value
      : {
          status: "failed",
          provider: "resend",
          messageId: null,
          error: "Unexpected error in email notification worker.",
        };

  const whatsappResult: ContactChannelResult =
    whatsappSettled.status === "fulfilled"
      ? whatsappSettled.value
      : {
          status: "failed",
          provider: "whatsapp_cloud",
          messageId: null,
          error: "Unexpected error in WhatsApp notification worker.",
        };

  if (supabase) {
    await supabase
      .from("contact_messages")
      .update({
        email_status: emailResult.status,
        email_provider_id: emailResult.messageId ?? null,
        email_error: emailResult.error ?? null,
        whatsapp_status: whatsappResult.status,
        whatsapp_message_id: whatsappResult.messageId ?? null,
        whatsapp_error: whatsappResult.error ?? null,
      })
      .eq("id", recordId);

    return normalizeOutcome(
      recordId,
      "supabase",
      emailResult,
      whatsappResult,
      false,
    );
  }

  devMessageBuffer.unshift({
    id: recordId,
    senderName: name,
    senderEmail: email,
    subject,
    message,
    status: "new",
    emailStatus: emailResult.status,
    emailProviderId: emailResult.messageId ?? null,
    emailError: emailResult.error ?? null,
    whatsappStatus: whatsappResult.status,
    whatsappMessageId: whatsappResult.messageId ?? null,
    whatsappError: whatsappResult.error ?? null,
    idempotencyKey: idempotencyKey ?? null,
    createdAt,
  });
  if (devMessageBuffer.length > 100) {
    devMessageBuffer.length = 100;
  }

  return normalizeOutcome(
    recordId,
    "memory-dev",
    emailResult,
    whatsappResult,
    false,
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
      "id,sender_name,sender_email,subject,message,status,email_status,email_provider_id,email_error,whatsapp_status,whatsapp_message_id,whatsapp_error,idempotency_key,created_at",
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
      emailStatus: (row.email_status as NotificationChannelStatus) ?? "pending",
      emailProviderId: row.email_provider_id ?? null,
      emailError: row.email_error ?? null,
      whatsappStatus:
        (row.whatsapp_status as NotificationChannelStatus) ?? "pending",
      whatsappMessageId: row.whatsapp_message_id ?? null,
      whatsappError: row.whatsapp_error ?? null,
      idempotencyKey: row.idempotency_key ?? null,
      createdAt: row.created_at,
    })),
    source: "supabase",
  };
}

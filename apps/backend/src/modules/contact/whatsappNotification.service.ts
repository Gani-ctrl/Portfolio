import type { ContactChannelResult } from "@portfolio/shared-types";
import type { BackendEnv } from "../../config/env.js";
import type { FetchLike } from "./emailNotification.service.js";

export interface WhatsAppNotificationPayload {
  name: string;
  email: string;
  subject: string;
  message: string;
  receivedAtIso: string;
}

function formatReadableTimestamp(iso: string): string {
  try {
    const date = new Date(iso);
    return `${date.toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      dateStyle: "medium",
      timeStyle: "short",
    })} IST`;
  } catch {
    return iso;
  }
}

export function formatWhatsAppNotificationBody(
  payload: WhatsAppNotificationPayload,
): string {
  return [
    "NEW PORTFOLIO CONTACT",
    `Name: ${payload.name}`,
    `Email: ${payload.email}`,
    `Subject: ${payload.subject}`,
    "Message:",
    payload.message,
    "Received:",
    formatReadableTimestamp(payload.receivedAtIso),
  ].join("\n");
}

function sanitizeTemplateParam(value: string, maxLen: number): string {
  const collapsed = value.replace(/\s+/g, " ").trim();
  return collapsed.length > maxLen ? `${collapsed.slice(0, maxLen - 3)}...` : collapsed;
}

function normalizeWhatsAppRecipient(raw: string): string {
  return raw.replace(/[^\d]/g, "");
}

function sanitizeProviderError(
  rawMessage: string,
  recipientDigits: string,
): string {
  let clean = rawMessage;
  if (recipientDigits) {
    clean = clean.replaceAll(recipientDigits, "[redacted]");
  }
  return clean.slice(0, 200);
}

async function waitMs(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Official Meta WhatsApp Cloud API notification delivery.
 * Recipient number is read strictly from server-side environment variables and never exposed.
 */
export async function sendMetaWhatsAppNotification(
  env: BackendEnv,
  payload: WhatsAppNotificationPayload,
  fetchImpl: FetchLike = fetch,
): Promise<ContactChannelResult> {
  if (
    !env.whatsappAccessToken ||
    !env.whatsappPhoneNumberId ||
    !env.whatsappRecipientNumber ||
    !env.whatsappTemplateName
  ) {
    return {
      status: "unconfigured",
      provider: "whatsapp_cloud",
      messageId: null,
      error:
        "Meta WhatsApp Cloud API credentials or approved template (WHATSAPP_TEMPLATE_NAME) are not configured on the backend.",
    };
  }

  const recipientDigits = normalizeWhatsAppRecipient(
    env.whatsappRecipientNumber,
  );
  if (recipientDigits.length < 10 || recipientDigits.length > 15) {
    return {
      status: "unconfigured",
      provider: "whatsapp_cloud",
      messageId: null,
      error: "WHATSAPP_RECIPIENT_NUMBER format is invalid on the server.",
    };
  }

  const endpoint = `https://graph.facebook.com/${env.whatsappApiVersion}/${env.whatsappPhoneNumberId}/messages`;
  const receivedLabel = formatReadableTimestamp(payload.receivedAtIso);

  const requestBody = {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: recipientDigits,
    type: "template",
    template: {
      name: env.whatsappTemplateName,
      language: { code: env.whatsappTemplateLang },
      components: [
        {
          type: "body",
          parameters: [
            { type: "text", text: sanitizeTemplateParam(payload.name, 80) },
            { type: "text", text: sanitizeTemplateParam(payload.email, 120) },
            { type: "text", text: sanitizeTemplateParam(payload.subject, 120) },
            { type: "text", text: sanitizeTemplateParam(payload.message, 900) },
            { type: "text", text: sanitizeTemplateParam(receivedLabel, 60) },
          ],
        },
      ],
    },
  };

  const maxAttempts = 3;
  const retryDelaysMs = [250, 600];
  let lastError = "WhatsApp delivery failed.";

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const response = await fetchImpl(endpoint, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${env.whatsappAccessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
      });

      if (response.ok) {
        const json = (await response.json()) as {
          messages?: Array<{ id?: string }>;
        };
        return {
          status: "sent",
          provider: "whatsapp_cloud",
          messageId: json.messages?.[0]?.id ?? null,
          error: null,
        };
      }

      const transient = response.status === 429 || response.status >= 500;
      let providerErrText = `Meta WhatsApp Cloud API returned HTTP ${response.status}.`;
      try {
        const errJson = (await response.json()) as {
          error?: { message?: string };
        };
        if (errJson.error?.message) {
          providerErrText = `Meta HTTP ${response.status}: ${sanitizeProviderError(errJson.error.message, recipientDigits)}`;
        }
      } catch {
        // Ignore unparseable provider body
      }

      lastError = providerErrText;
      if (!transient || attempt === maxAttempts) {
        return {
          status: "failed",
          provider: "whatsapp_cloud",
          messageId: null,
          error: lastError,
        };
      }
    } catch {
      lastError = "Network error communicating with Meta WhatsApp Cloud API.";
      if (attempt === maxAttempts) {
        return {
          status: "failed",
          provider: "whatsapp_cloud",
          messageId: null,
          error: lastError,
        };
      }
    }

    await waitMs(retryDelaysMs[attempt - 1] ?? 400);
  }

  return {
    status: "failed",
    provider: "whatsapp_cloud",
    messageId: null,
    error: lastError,
  };
}

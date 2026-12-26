import type { ContactChannelResult } from "@portfolio/shared-types";
import type { BackendEnv } from "../../config/env.js";

export interface EmailAttachmentInput {
  filename: string;
  mimeType: string;
  sizeBytes: number;
  buffer: Buffer;
}

export interface EmailNotificationPayload {
  name: string;
  email: string;
  subject: string;
  message: string;
  receivedAtIso: string;
  idempotencyKey?: string;
  attachments?: EmailAttachmentInput[];
}

export type FetchLike = typeof fetch;

function sanitizeHeaderText(value: string): string {
  return value.replace(/[\r\n]+/g, " ").trim();
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function formatReadableTimestamp(iso: string): string {
  try {
    const date = new Date(iso);
    return `${date.toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      dateStyle: "medium",
      timeStyle: "short",
    })} IST (${iso})`;
  } catch {
    return iso;
  }
}

export function buildPortfolioContactEmailHtml(
  payload: EmailNotificationPayload,
): string {
  const safeName = escapeHtml(payload.name);
  const safeEmail = escapeHtml(payload.email);
  const safeSubject = escapeHtml(payload.subject);
  const safeMessage = escapeHtml(payload.message).replace(/\n/g, "<br />");
  const safeTime = escapeHtml(formatReadableTimestamp(payload.receivedAtIso));
  const attachmentsHtml =
    payload.attachments && payload.attachments.length > 0
      ? `<div style="margin-top:16px;padding:14px 16px;background-color:#0B1220;border:1px solid rgba(233,189,114,0.22);border-radius:12px;">
            <p style="margin:0 0 8px;font-size:11px;letter-spacing:0.15em;text-transform:uppercase;color:#E9BD72;">Attachments (${payload.attachments.length})</p>
            <ul style="margin:0;padding-left:18px;font-size:13px;color:#B8C2D2;line-height:1.6;">
              ${payload.attachments
                .map(
                  (att) =>
                    `<li>${escapeHtml(att.filename)} (${Math.max(1, Math.round(att.sizeBytes / 1024))} KB)</li>`,
                )
                .join("")}
            </ul>
          </div>`
      : "";

  return `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:24px;background-color:#080A10;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#F5F7FC;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background-color:#111A29;border:1px solid rgba(233,189,114,0.34);border-radius:16px;overflow:hidden;">
      <tr>
        <td style="padding:24px 28px;background:linear-gradient(135deg,#101B2D 0%,#0B1220 100%);border-bottom:1px solid rgba(184,194,210,0.14);">
          <p style="margin:0 0 6px;font-size:11px;letter-spacing:0.2em;text-transform:uppercase;color:#E9BD72;">Portfolio Inquiry Notification</p>
          <h1 style="margin:0;font-size:20px;font-weight:700;color:#F5F7FC;">New Contact from ${safeName}</h1>
        </td>
      </tr>
      <tr>
        <td style="padding:24px 28px;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-bottom:20px;">
            <tr>
              <td style="padding:8px 0;font-size:12px;color:#8290A3;width:110px;">Visitor Name</td>
              <td style="padding:8px 0;font-size:14px;font-weight:600;color:#F5F7FC;">${safeName}</td>
            </tr>
            <tr>
              <td style="padding:8px 0;font-size:12px;color:#8290A3;">Reply Email</td>
              <td style="padding:8px 0;font-size:14px;font-weight:600;color:#E9BD72;"><a href="mailto:${safeEmail}" style="color:#E9BD72;text-decoration:none;">${safeEmail}</a></td>
            </tr>
            <tr>
              <td style="padding:8px 0;font-size:12px;color:#8290A3;">Subject</td>
              <td style="padding:8px 0;font-size:14px;color:#F5F7FC;">${safeSubject}</td>
            </tr>
            <tr>
              <td style="padding:8px 0;font-size:12px;color:#8290A3;">Received</td>
              <td style="padding:8px 0;font-size:13px;color:#B8C2D2;">${safeTime}</td>
            </tr>
          </table>
          <div style="padding:18px;background-color:#0B1220;border:1px solid rgba(184,194,210,0.14);border-radius:12px;">
            <p style="margin:0 0 8px;font-size:11px;letter-spacing:0.15em;text-transform:uppercase;color:#8290A3;">Message</p>
            <p style="margin:0;font-size:14px;line-height:1.65;color:#F5F7FC;">${safeMessage}</p>
          </div>
          ${attachmentsHtml}
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

async function waitMs(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

export async function sendResendEmailNotification(
  env: BackendEnv,
  payload: EmailNotificationPayload,
  fetchImpl: FetchLike = fetch,
): Promise<ContactChannelResult> {
  if (!env.resendApiKey || !env.emailFrom) {
    return {
      status: "unconfigured",
      provider: "resend",
      messageId: null,
      error:
        "Resend credentials (RESEND_API_KEY, EMAIL_FROM) are not configured on the backend.",
    };
  }

  const safeVisitorName = sanitizeHeaderText(payload.name);
  const safeSubject = `New Portfolio Contact — ${safeVisitorName}`;
  const html = buildPortfolioContactEmailHtml(payload);
  const text = [
    "NEW PORTFOLIO CONTACT",
    `Name: ${payload.name}`,
    `Email: ${payload.email}`,
    `Subject: ${payload.subject}`,
    "",
    "Message:",
    payload.message,
    ...(payload.attachments && payload.attachments.length > 0
      ? [
          "",
          "Attachments:",
          ...payload.attachments.map(
            (att) =>
              `- ${att.filename} (${Math.max(1, Math.round(att.sizeBytes / 1024))} KB)`,
          ),
        ]
      : []),
    "",
    `Received: ${formatReadableTimestamp(payload.receivedAtIso)}`,
  ].join("\n");

  const resendAttachments =
    payload.attachments && payload.attachments.length > 0
      ? payload.attachments.map((att) => ({
          filename: att.filename,
          content: att.buffer.toString("base64"),
        }))
      : undefined;

  const maxAttempts = 3;
  const retryDelaysMs = [250, 600];
  let lastError = "Email delivery failed.";

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const response = await fetchImpl("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${env.resendApiKey}`,
          "Content-Type": "application/json",
          ...(payload.idempotencyKey
            ? { "Idempotency-Key": `portfolio-email-${payload.idempotencyKey}` }
            : {}),
        },
        body: JSON.stringify({
          from: env.emailFrom,
          to: [env.contactEmail],
          reply_to: payload.email.trim(),
          subject: safeSubject,
          html,
          text,
          ...(resendAttachments ? { attachments: resendAttachments } : {}),
        }),
      });

      if (response.ok) {
        const json = (await response.json()) as { id?: string };
        return {
          status: "sent",
          provider: "resend",
          messageId: json.id ?? null,
          error: null,
        };
      }

      const transient = response.status === 429 || response.status >= 500;
      let providerErrText = `Resend returned HTTP ${response.status}.`;
      try {
        const errJson = (await response.json()) as {
          message?: string;
          name?: string;
        };
        if (errJson.message) {
          providerErrText = `Resend HTTP ${response.status}: ${errJson.message.slice(0, 180)}`;
        }
      } catch {
        // Keep HTTP status fallback message
      }
      lastError = providerErrText;
      if (!transient || attempt === maxAttempts) {
        if (env.nodeEnv !== "test") {
          console.error(`[contact/resend] delivery failed: ${lastError}`);
        }
        return {
          status: "failed",
          provider: "resend",
          messageId: null,
          error: lastError,
        };
      }
    } catch (err) {
      lastError =
        err instanceof Error && err.message
          ? `Resend network error: ${err.message.slice(0, 120)}`
          : "Network error communicating with Resend API.";
      if (attempt === maxAttempts) {
        if (env.nodeEnv !== "test") {
          console.error(`[contact/resend] ${lastError}`);
        }
        return {
          status: "failed",
          provider: "resend",
          messageId: null,
          error: lastError,
        };
      }
    }

    await waitMs(retryDelaysMs[attempt - 1] ?? 400);
  }

  return {
    status: "failed",
    provider: "resend",
    messageId: null,
    error: lastError,
  };
}

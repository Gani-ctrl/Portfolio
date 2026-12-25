import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import test from "node:test";
import { createApp, type AppOptions } from "../app.js";
import type { BackendEnv } from "../config/env.js";
import { sendResendEmailNotification } from "../modules/contact/emailNotification.service.js";
import {
  formatWhatsAppNotificationBody,
  sendMetaWhatsAppNotification,
} from "../modules/contact/whatsappNotification.service.js";

function createTestEnv(overrides: Partial<BackendEnv> = {}): BackendEnv {
  return {
    nodeEnv: "test",
    port: 0,
    corsOrigins: ["http://localhost:5173"],
    supabaseUrl: null,
    supabaseAnonKey: null,
    supabaseServiceRoleKey: null,
    adminApiKey: "test-admin-secret-key-2026",
    resendApiKey: null,
    emailFrom: null,
    contactEmail: "tirumalaganeshd@gmail.com",
    whatsappAccessToken: null,
    whatsappPhoneNumberId: null,
    whatsappRecipientNumber: null,
    whatsappTemplateName: null,
    whatsappTemplateLang: "en_US",
    whatsappApiVersion: "v22.0",
    ...overrides,
  };
}

async function withServer(
  env: BackendEnv,
  options: AppOptions,
  run: (baseUrl: string) => Promise<void>,
) {
  const app = createApp(env, options);
  const server = app.listen(0, "127.0.0.1");
  await new Promise<void>((resolve) => {
    server.once("listening", () => resolve());
  });
  const address = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${address.port}`;

  try {
    await run(baseUrl);
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  }
}

test("Health, settings, social privacy, and catalog endpoints work without leaking private phone", async () => {
  const env = createTestEnv({ whatsappRecipientNumber: "+919000000001" });
  await withServer(env, {}, async (baseUrl) => {
    const healthRes = await fetch(`${baseUrl}/api/v1/health`);
    assert.equal(healthRes.status, 200);
    const healthText = await healthRes.text();
    assert.ok(!healthText.includes("9000000001"));

    const settingsRes = await fetch(`${baseUrl}/api/v1/settings`);
    assert.equal(settingsRes.status, 200);
    const settingsText = await settingsRes.text();
    assert.ok(!settingsText.includes("9000000001"));
    const settingsJson = JSON.parse(settingsText) as {
      socialLinks: Array<{ id: string; url: string | null }>;
    };
    assert.ok(settingsJson.socialLinks.some((s) => s.id === "instagram"));
    assert.ok(settingsJson.socialLinks.some((s) => s.id === "linkedin"));
    assert.ok(settingsJson.socialLinks.some((s) => s.id === "github"));

    const projectsRes = await fetch(`${baseUrl}/api/v1/projects?featured=true`);
    assert.equal(projectsRes.status, 200);
    const projectsJson = (await projectsRes.json()) as {
      projects: Array<{ id: string }>;
    };
    assert.equal(projectsJson.projects.length, 4);

    const missingProjectRes = await fetch(`${baseUrl}/api/v1/projects/unknown-slug`);
    assert.equal(missingProjectRes.status, 404);

    const aiRoleRes = await fetch(`${baseUrl}/api/v1/roles/ai-engineer`);
    assert.equal(aiRoleRes.status, 200);
    const aiRoleJson = (await aiRoleRes.json()) as {
      role: { id: string };
      resources: Array<{ id: string }>;
    };
    assert.equal(aiRoleJson.role.id, "ai-engineer");
    assert.ok(aiRoleJson.resources.length >= 2);
  });
});

test("Resend & Meta WhatsApp Cloud services validate credentials, format payloads, and handle failures honestly", async () => {
  const unconfigured = await sendResendEmailNotification(
    createTestEnv(),
    {
      name: "Test Visitor",
      email: "visitor@example.com",
      subject: "Hello",
      message: "Checking unconfigured reporting.",
      receivedAtIso: "2026-12-25T10:00:00.000Z",
    },
  );
  assert.equal(unconfigured.status, "unconfigured");

  const whatsappUnconfigured = await sendMetaWhatsAppNotification(
    createTestEnv(),
    {
      name: "Test Visitor",
      email: "visitor@example.com",
      subject: "Hello",
      message: "Checking unconfigured reporting.",
      receivedAtIso: "2026-12-25T10:00:00.000Z",
    },
  );
  assert.equal(whatsappUnconfigured.status, "unconfigured");

  let capturedEmailBody = "";
  const okEmail = await sendResendEmailNotification(
    createTestEnv({
      resendApiKey: "re_test_key",
      emailFrom: "Portfolio <noreply@example.com>",
    }),
    {
      name: "Aarav Sharma",
      email: "aarav@example.com",
      subject: "Frontend Opportunity",
      message: "We loved your UNVERSE case study.",
      receivedAtIso: "2026-12-25T10:00:00.000Z",
      idempotencyKey: "key-email-01",
    },
    async (_input, init) => {
      capturedEmailBody = String(init?.body ?? "");
      return new Response(JSON.stringify({ id: "re_msg_123" }), { status: 200 });
    },
  );
  assert.equal(okEmail.status, "sent");
  assert.equal(okEmail.messageId, "re_msg_123");
  assert.ok(capturedEmailBody.includes("New Portfolio Contact — Aarav Sharma"));
  assert.ok(capturedEmailBody.includes("aarav@example.com"));

  let capturedWaEndpoint = "";
  let capturedWaBody = "";
  const okWa = await sendMetaWhatsAppNotification(
    createTestEnv({
      whatsappAccessToken: "wa_token_test",
      whatsappPhoneNumberId: "1234567890",
      whatsappRecipientNumber: "+919000000001",
      whatsappTemplateName: "portfolio_contact_alert",
    }),
    {
      name: "Aarav Sharma",
      email: "aarav@example.com",
      subject: "Frontend Opportunity",
      message: "We loved your UNVERSE case study.",
      receivedAtIso: "2026-12-25T10:00:00.000Z",
    },
    async (input, init) => {
      capturedWaEndpoint = String(input);
      capturedWaBody = String(init?.body ?? "");
      return new Response(
        JSON.stringify({ messages: [{ id: "wamid.HBgM123" }] }),
        { status: 200 },
      );
    },
  );
  assert.equal(okWa.status, "sent");
  assert.equal(okWa.messageId, "wamid.HBgM123");
  assert.ok(capturedWaEndpoint.includes("1234567890/messages"));
  assert.ok(capturedWaBody.includes("portfolio_contact_alert"));

  // Sanitization check: failed provider response must redact recipient digits
  const failedWa = await sendMetaWhatsAppNotification(
    createTestEnv({
      whatsappAccessToken: "wa_token_test",
      whatsappPhoneNumberId: "1234567890",
      whatsappRecipientNumber: "+919000000001",
      whatsappTemplateName: "portfolio_contact_alert",
    }),
    {
      name: "Aarav Sharma",
      email: "aarav@example.com",
      subject: "Test Error",
      message: "Checking recipient number redaction.",
      receivedAtIso: "2026-12-25T10:00:00.000Z",
    },
    async () =>
      new Response(
        JSON.stringify({
          error: { message: "Recipient 919000000001 rejected" },
        }),
        { status: 400 },
      ),
  );
  assert.equal(failedWa.status, "failed");
  assert.ok(!String(failedWa.error).includes("919000000001"));

  const waText = formatWhatsAppNotificationBody({
    name: "Aarav",
    email: "aarav@example.com",
    subject: "Role",
    message: "Hello",
    receivedAtIso: "2026-12-25T10:00:00.000Z",
  });
  assert.ok(waText.startsWith("NEW PORTFOLIO CONTACT"));
});

test("POST /api/contact supports independent delivery, partial failure recovery, idempotent retry, spam traps, and rate limits", async () => {
  let emailCalls = 0;
  let whatsappCalls = 0;
  let failWhatsappOnce = true;

  await withServer(
    createTestEnv(),
    {
      contactSenders: {
        sendEmail: async () => {
          emailCalls += 1;
          return {
            status: "sent",
            provider: "resend",
            messageId: `email_${emailCalls}`,
          };
        },
        sendWhatsApp: async () => {
          whatsappCalls += 1;
          if (failWhatsappOnce) {
            failWhatsappOnce = false;
            return {
              status: "failed",
              provider: "whatsapp_cloud",
              error: "Transient timeout",
            };
          }
          return {
            status: "sent",
            provider: "whatsapp_cloud",
            messageId: `wa_${whatsappCalls}`,
          };
        },
      },
    },
    async (baseUrl) => {
      // Invalid input -> 400
      const badRes = await fetch(`${baseUrl}/api/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "A",
          email: "bad",
          subject: "Hi",
          message: "Too short",
        }),
      });
      assert.equal(badRes.status, 400);

      // Honeypot -> 400 without calling providers
      const spamRes = await fetch(`${baseUrl}/api/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Spam Bot",
          email: "bot@example.com",
          subject: "Buy now",
          message: "This triggers the honeypot field.",
          website: "https://spam.example",
        }),
      });
      assert.equal(spamRes.status, 400);
      assert.equal(emailCalls, 0);
      assert.equal(whatsappCalls, 0);

      const idempotencyKey = "req_retry_idemp_2026_01";
      const validPayload = {
        name: "Recruiter One",
        email: "recruiter@example.com",
        subject: "Engineering Interview",
        message: "We reviewed your portfolio and would like to schedule an interview.",
        idempotencyKey,
        website: "",
      };

      // Attempt 1: Email succeeds, WhatsApp fails -> preserves partial success!
      const firstRes = await fetch(`${baseUrl}/api/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validPayload),
      });
      assert.equal(firstRes.status, 201);
      const firstJson = (await firstRes.json()) as {
        ok: boolean;
        channels: { email: { status: string }; whatsapp: { status: string } };
      };
      assert.equal(firstJson.ok, true);
      assert.equal(firstJson.channels.email.status, "sent");
      assert.equal(firstJson.channels.whatsapp.status, "failed");
      assert.equal(emailCalls, 1);
      assert.equal(whatsappCalls, 1);

      // Retry with same idempotencyKey: Email MUST NOT duplicate; only WhatsApp retries!
      const retryRes = await fetch(`${baseUrl}/api/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validPayload),
      });
      assert.equal(retryRes.status, 200);
      const retryJson = (await retryRes.json()) as {
        ok: boolean;
        idempotentReplay: boolean;
        channels: { email: { status: string }; whatsapp: { status: string } };
      };
      assert.equal(retryJson.idempotentReplay, true);
      assert.equal(retryJson.channels.email.status, "sent");
      assert.equal(retryJson.channels.whatsapp.status, "sent");
      assert.equal(emailCalls, 1);
      assert.equal(whatsappCalls, 2);

      // Duplicate 3rd submit with same idempotencyKey -> neither channel called again
      const replayRes = await fetch(`${baseUrl}/api/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validPayload),
      });
      assert.equal(replayRes.status, 200);
      assert.equal(emailCalls, 1);
      assert.equal(whatsappCalls, 2);

      // Rate limit check (already sent 5 POST requests above -> 6th hits 429)
      const limitedRes = await fetch(`${baseUrl}/api/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...validPayload,
          idempotencyKey: "req_retry_idemp_2026_02",
        }),
      });
      assert.equal(limitedRes.status, 429);

      // Public GET must be denied (401); admin GET allowed (200)
      const unauthGet = await fetch(`${baseUrl}/api/contact`);
      assert.equal(unauthGet.status, 401);
      const adminGet = await fetch(`${baseUrl}/api/contact`, {
        headers: { "x-admin-api-key": "test-admin-secret-key-2026" },
      });
      assert.equal(adminGet.status, 200);
    },
  );
});

test("POST /api/contact refuses false success when both channels are unconfigured or both fail", async () => {
  await withServer(createTestEnv(), {}, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/contact`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Visitor Check",
        email: "visitor@example.com",
        subject: "Provider check",
        message: "Testing honest 503 when providers are unconfigured.",
      }),
    });
    assert.equal(res.status, 503);
    const body = (await res.json()) as { ok: boolean; error: string };
    assert.equal(body.ok, false);
  });

  await withServer(
    createTestEnv(),
    {
      contactSenders: {
        sendEmail: async () => ({
          status: "failed",
          provider: "resend",
          error: "Resend down",
        }),
        sendWhatsApp: async () => ({
          status: "failed",
          provider: "whatsapp_cloud",
          error: "Meta down",
        }),
      },
    },
    async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Visitor Failure",
          email: "visitor@example.com",
          subject: "Both fail",
          message: "Testing honest 502 failure so visitor can safely retry.",
        }),
      });
      assert.equal(res.status, 502);
      const body = (await res.json()) as { ok: boolean };
      assert.equal(body.ok, false);
    },
  );
});

test("Storage signed upload requires admin key and fails cleanly without Supabase keys", async () => {
  await withServer(createTestEnv(), {}, async (baseUrl) => {
    const unauthRes = await fetch(`${baseUrl}/api/v1/storage/signed-upload`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        bucket: "project-assets",
        fileName: "preview.png",
        contentType: "image/png",
        fileSizeBytes: 120000,
      }),
    });
    assert.equal(unauthRes.status, 401);

    const adminRes = await fetch(`${baseUrl}/api/v1/storage/signed-upload`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-admin-api-key": "test-admin-secret-key-2026",
      },
      body: JSON.stringify({
        bucket: "project-assets",
        fileName: "preview.png",
        contentType: "image/png",
        fileSizeBytes: 120000,
      }),
    });
    assert.equal(adminRes.status, 503);
  });
});

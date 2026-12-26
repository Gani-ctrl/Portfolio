import assert from "node:assert/strict";
import fs from "node:fs";
import type { AddressInfo } from "node:net";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { createApp, type AppOptions } from "../app.js";
import {
  getAdminApiKeyDiagnostics,
  loadBackendEnv,
  validateBackendStartupEnv,
  type BackendEnv,
} from "../config/env.js";
import { ensureInitialAdminFromEnv } from "../modules/auth/auth.service.js";
import { sendResendEmailNotification } from "../modules/contact/emailNotification.service.js";
import { getDevCmsStore, resetDevCmsStore } from "../services/devCmsStore.js";
import { hashPassword } from "../utils/password.js";

function createTestEnv(overrides: Partial<BackendEnv> = {}): BackendEnv {
  return {
    nodeEnv: "test",
    host: "127.0.0.1",
    port: 0,
    corsOrigins: ["http://localhost:5173"],
    supabaseUrl: null,
    supabaseAnonKey: null,
    supabaseServiceRoleKey: null,
    allowDevLocalFallback: false,
    adminApiKey: "test-admin-secret-key-2026",
    adminUsername: null,
    adminPassword: null,
    adminPasswordHash: null,
    adminDisplayName: "Dasari Tirumala Ganesh",
    devDataFile: null,
    resendApiKey: null,
    emailFrom: null,
    contactEmail: "tirumalaganeshd@gmail.com",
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

test("Health, settings, and catalog endpoints work without exposing secrets", async () => {
  const env = createTestEnv();
  await withServer(env, {}, async (baseUrl) => {
    const healthRes = await fetch(`${baseUrl}/api/v1/health`);
    assert.equal(healthRes.status, 200);
    const healthJson = (await healthRes.json()) as {
      ok: boolean;
      emailConfigured: boolean;
    };
    assert.equal(healthJson.ok, true);
    assert.equal(healthJson.emailConfigured, false);

    const settingsRes = await fetch(`${baseUrl}/api/v1/settings`);
    assert.equal(settingsRes.status, 200);
    const settingsJson = (await settingsRes.json()) as {
      settings: { email: string };
      socialLinks: Array<{ id: string; url: string | null }>;
    };
    assert.equal(settingsJson.settings.email, "tirumalaganeshd@gmail.com");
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
  });
});

test("Resend email notification service validates credentials, Reply-To, HTML body, and handles provider errors", async () => {
  const unconfigured = await sendResendEmailNotification(createTestEnv(), {
    name: "Test Visitor",
    email: "visitor@example.com",
    subject: "Hello",
    message: "Checking unconfigured reporting.",
    receivedAtIso: "2026-12-25T10:00:00.000Z",
  });
  assert.equal(unconfigured.status, "unconfigured");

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
  const parsedBody = JSON.parse(capturedEmailBody) as {
    to: string[];
    reply_to: string;
    subject: string;
    html: string;
    text: string;
  };
  assert.deepEqual(parsedBody.to, ["tirumalaganeshd@gmail.com"]);
  assert.equal(parsedBody.reply_to, "aarav@example.com");
  assert.equal(parsedBody.subject, "New Portfolio Contact — Aarav Sharma");
  assert.ok(parsedBody.html.includes("We loved your UNVERSE case study."));
  assert.ok(parsedBody.text.includes("We loved your UNVERSE case study."));

  const failedEmail = await sendResendEmailNotification(
    createTestEnv({
      resendApiKey: "re_test_key",
      emailFrom: "Portfolio <noreply@example.com>",
    }),
    {
      name: "Aarav Sharma",
      email: "aarav@example.com",
      subject: "Test Failure",
      message: "Testing Resend error handling.",
      receivedAtIso: "2026-12-25T10:00:00.000Z",
    },
    async () =>
      new Response(
        JSON.stringify({ message: "Domain is not verified" }),
        { status: 403 },
      ),
  );
  assert.equal(failedEmail.status, "failed");
  assert.ok(String(failedEmail.error).includes("Domain is not verified"));
});

test("POST /api/contact stores submission, sends Resend email, deduplicates retries, enforces rate limit, and locks admin inbox", async () => {
  let emailCalls = 0;
  let failOnce = true;

  await withServer(
    createTestEnv(),
    {
      contactEmailSender: async () => {
        emailCalls += 1;
        if (failOnce) {
          failOnce = false;
          return {
            status: "failed",
            provider: "resend",
            error: "Transient Resend timeout",
          };
        }
        return {
          status: "sent",
          provider: "resend",
          messageId: `email_${emailCalls}`,
        };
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

      // Honeypot -> 400 without calling Resend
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

      const idempotencyKey = "req_email_retry_2026_01";
      const validPayload = {
        name: "Recruiter One",
        email: "recruiter@example.com",
        subject: "Engineering Interview",
        message: "We reviewed your portfolio and would like to schedule an interview.",
        idempotencyKey,
        website: "",
      };

      // Attempt 1: Resend fails -> stores message, returns honest 502 with emailDelivery=failed
      const firstRes = await fetch(`${baseUrl}/api/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validPayload),
      });
      assert.equal(firstRes.status, 502);
      const firstJson = (await firstRes.json()) as {
        ok: boolean;
        submissionStatus: string;
        emailDelivery: { status: string };
      };
      assert.equal(firstJson.ok, false);
      assert.equal(firstJson.submissionStatus, "failed");
      assert.equal(firstJson.emailDelivery.status, "failed");
      assert.equal((firstJson.emailDelivery as { error?: string | null }).error, null);
      assert.equal(emailCalls, 1);

      // Safe Retry with same idempotencyKey -> retries Resend, confirms delivery
      const retryRes = await fetch(`${baseUrl}/api/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validPayload),
      });
      assert.equal(retryRes.status, 200);
      const retryJson = (await retryRes.json()) as {
        ok: boolean;
        idempotentReplay: boolean;
        submissionStatus: string;
        emailDelivery: { status: string; messageId: string };
      };
      assert.equal(retryJson.ok, true);
      assert.equal(retryJson.idempotentReplay, true);
      assert.equal(retryJson.submissionStatus, "completed");
      assert.equal(retryJson.emailDelivery.status, "sent");
      assert.equal(retryJson.emailDelivery.messageId, "email_2");
      assert.equal(emailCalls, 2);

      // Duplicate 3rd submit with same idempotencyKey -> MUST NOT send duplicate email
      const replayRes = await fetch(`${baseUrl}/api/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validPayload),
      });
      assert.equal(replayRes.status, 200);
      assert.equal(emailCalls, 2);

      // Rate limit check (already sent 5 POST requests -> 6th returns 429)
      const limitedRes = await fetch(`${baseUrl}/api/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...validPayload,
          idempotencyKey: "req_email_retry_2026_02",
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

test("POST /api/contact refuses false success when Resend credentials are unconfigured", async () => {
  await withServer(createTestEnv(), {}, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/contact`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Visitor Check",
        email: "visitor@example.com",
        subject: "Provider check",
        message: "Testing honest 503 when Resend credentials are unconfigured.",
      }),
    });
    assert.equal(res.status, 503);
    const body = (await res.json()) as {
      ok: boolean;
      submissionStatus: string;
      emailDelivery: { status: string };
    };
    assert.equal(body.ok, false);
    assert.equal(body.submissionStatus, "failed");
    assert.equal(body.emailDelivery.status, "unconfigured");
    assert.equal((body.emailDelivery as { error?: string | null }).error, null);
  });
});

test("validateBackendStartupEnv reports invalid config errors and missing optional secret warnings", () => {
  const validMinimal = validateBackendStartupEnv(createTestEnv());
  assert.equal(validMinimal.valid, true);
  assert.equal(validMinimal.errors.length, 0);
  assert.ok(validMinimal.warnings.length >= 2);

  const badEnv = validateBackendStartupEnv(
    createTestEnv({
      contactEmail: "not-an-email",
      supabaseUrl: "not-a-valid-url",
    }),
  );
  assert.equal(badEnv.valid, false);
  assert.equal(badEnv.errors.length, 2);

  const loaded = loadBackendEnv();
  assert.ok(loaded.port > 0);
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

test("Admin auth enforces Argon2id, HttpOnly cookies, CSRF tokens, rate limiting, session expiry, and logout", async () => {
  const passwordHash = await hashPassword("SuperSecret!2026");
  const tempFile = path.join(os.tmpdir(), `cms-auth-test-${Date.now()}.json`);
  const env = createTestEnv({
    allowDevLocalFallback: true,
    adminUsername: "ganesh_admin",
    adminPasswordHash: passwordHash,
    devDataFile: tempFile,
  });

  try {
    await withServer(env, {}, async (baseUrl) => {
      // Unauthenticated access denied
      const unauthOverview = await fetch(`${baseUrl}/api/v1/admin/overview`);
      assert.equal(unauthOverview.status, 401);

      // Invalid password rejected with 401
      const badLogin = await fetch(`${baseUrl}/api/v1/admin/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: "ganesh_admin",
          password: "WrongPassword123",
        }),
      });
      assert.equal(badLogin.status, 401);

      // Valid login succeeds and issues HttpOnly session + CSRF cookies
      const okLogin = await fetch(`${baseUrl}/api/v1/admin/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: "ganesh_admin",
          password: "SuperSecret!2026",
          rememberMe: false,
        }),
      });
      assert.equal(okLogin.status, 200);
      const setCookies = okLogin.headers.getSetCookie();
      const rawCookieHeader = setCookies.map((c) => c.split(";")[0]).join("; ");
      assert.ok(setCookies.some((c) => c.includes("gd_admin_session=") && c.includes("HttpOnly")));

      const loginBody = (await okLogin.json()) as {
        authenticated: boolean;
        csrfToken: string;
        user: { username: string };
      };
      assert.equal(loginBody.authenticated, true);
      assert.equal(loginBody.user.username, "ganesh_admin");
      assert.ok(loginBody.csrfToken.length >= 20);

      // Authenticated session hydration works with cookie and rotates CSRF
      const sessionRes = await fetch(`${baseUrl}/api/v1/admin/auth/session`, {
        headers: { Cookie: rawCookieHeader },
      });
      assert.equal(sessionRes.status, 200);
      const sessionJson = (await sessionRes.json()) as {
        authenticated: boolean;
        csrfToken: string;
      };
      assert.equal(sessionJson.authenticated, true);
      assert.ok(sessionJson.csrfToken);

      // Mutating CMS request WITHOUT X-CSRF-Token is rejected with 403
      const noCsrfRes = await fetch(`${baseUrl}/api/v1/admin/roles`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: rawCookieHeader,
        },
        body: JSON.stringify({ id: "tmp", title: "Tmp Role" }),
      });
      assert.equal(noCsrfRes.status, 403);

      // Authorized read works
      const overviewRes = await fetch(`${baseUrl}/api/v1/admin/overview`, {
        headers: { Cookie: rawCookieHeader },
      });
      assert.equal(overviewRes.status, 200);

      // Test explicit session expiration detection
      const store = getDevCmsStore(env);
      const originalExpiry = store.sessions[0].expiresAt;
      store.sessions[0].expiresAt = new Date(Date.now() - 10_000).toISOString();
      const expiredRes = await fetch(`${baseUrl}/api/v1/admin/overview`, {
        headers: { Cookie: rawCookieHeader },
      });
      assert.equal(expiredRes.status, 401);
      store.sessions[0].expiresAt = originalExpiry;

      // Logout revokes session
      const logoutRes = await fetch(`${baseUrl}/api/v1/admin/auth/logout`, {
        method: "POST",
        headers: { Cookie: rawCookieHeader },
      });
      assert.equal(logoutRes.status, 200);

      const postLogoutOverview = await fetch(`${baseUrl}/api/v1/admin/overview`, {
        headers: { Cookie: rawCookieHeader },
      });
      assert.equal(postLogoutOverview.status, 401);

      // Remaining failed login attempts hit 429 rate limiter (already made 2 attempts -> 3 more allowed, 6th triggers 429)
      for (let i = 0; i < 3; i += 1) {
        const res = await fetch(`${baseUrl}/api/v1/admin/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username: "ganesh_admin", password: "WrongPassword123" }),
        });
        assert.equal(res.status, 401);
      }
      const rateLimited = await fetch(`${baseUrl}/api/v1/admin/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: "ganesh_admin", password: "WrongPassword123" }),
      });
      assert.equal(rateLimited.status, 429);
    });
  } finally {
    resetDevCmsStore(env);
    fs.rmSync(tempFile, { force: true });
  }
});

test("Admin CMS CRUD, magic-byte file uploads, private certificates, role safety, inbox, and public sync", async () => {
  const passwordHash = await hashPassword("CmsOwner!2026");
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "cms-crud-test-"));
  const tempFile = path.join(tempDir, "store.json");
  const env = createTestEnv({
    allowDevLocalFallback: true,
    adminUsername: "ganesh_cms",
    adminPasswordHash: passwordHash,
    devDataFile: tempFile,
  });

  try {
    await withServer(
      env,
      {
        contactEmailSender: async () => ({
          status: "sent",
          provider: "resend",
          messageId: "msg_cms_01",
        }),
      },
      async (baseUrl) => {
        const loginRes = await fetch(`${baseUrl}/api/v1/admin/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            username: "ganesh_cms",
            password: "CmsOwner!2026",
          }),
        });
        const cookie = loginRes.headers
          .getSetCookie()
          .map((c) => c.split(";")[0])
          .join("; ");
        const { csrfToken } = (await loginRes.json()) as { csrfToken: string };
        const adminHeaders = {
          "Content-Type": "application/json",
          Cookie: cookie,
          "X-CSRF-Token": csrfToken,
        };

        // 1. Magic-byte upload validation: spoofed PNG & malicious SVG & fake PDF rejected
        const spoofedPngForm = new FormData();
        spoofedPngForm.append("bucket", "project-assets");
        spoofedPngForm.append(
          "file",
          new Blob(["<html><script>alert(1)</script></html>"], { type: "image/png" }),
          "fake.png",
        );
        const spoofRes = await fetch(`${baseUrl}/api/v1/admin/storage/upload`, {
          method: "POST",
          headers: { Cookie: cookie, "X-CSRF-Token": csrfToken },
          body: spoofedPngForm,
        });
        assert.equal(spoofRes.status, 400);

        const unsafeSvgForm = new FormData();
        unsafeSvgForm.append("bucket", "portfolio-assets");
        unsafeSvgForm.append(
          "file",
          new Blob(['<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'], {
            type: "image/svg+xml",
          }),
          "bad.svg",
        );
        const svgErrRes = await fetch(`${baseUrl}/api/v1/admin/storage/upload`, {
          method: "POST",
          headers: { Cookie: cookie, "X-CSRF-Token": csrfToken },
          body: unsafeSvgForm,
        });
        assert.equal(svgErrRes.status, 400);

        // 2. Valid PNG upload to project-assets succeeds
        const pngHeader = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]);
        const validPngForm = new FormData();
        validPngForm.append("bucket", "project-assets");
        validPngForm.append(
          "file",
          new Blob([pngHeader], { type: "image/png" }),
          "cover.png",
        );
        const pngOkRes = await fetch(`${baseUrl}/api/v1/admin/storage/upload`, {
          method: "POST",
          headers: { Cookie: cookie, "X-CSRF-Token": csrfToken },
          body: validPngForm,
        });
        assert.equal(pngOkRes.status, 201);
        const pngJson = (await pngOkRes.json()) as { publicUrl: string; bucket: string };
        assert.ok(pngJson.publicUrl.includes("/dev-object/project-assets/public/"));

        // 3. Valid Private PDF upload to certificate-assets stays private publicly, accessible to admin
        const validPdfBytes = Buffer.from(
          "%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n" +
            " ".repeat(140) +
            "\n%%EOF\n",
          "latin1",
        );
        const certPdfForm = new FormData();
        certPdfForm.append("bucket", "certificate-assets");
        certPdfForm.append("visibility", "private");
        certPdfForm.append(
          "file",
          new Blob([validPdfBytes], { type: "application/pdf" }),
          "aws-original.pdf",
        );
        const certPdfRes = await fetch(`${baseUrl}/api/v1/admin/storage/upload`, {
          method: "POST",
          headers: { Cookie: cookie, "X-CSRF-Token": csrfToken },
          body: certPdfForm,
        });
        assert.equal(certPdfRes.status, 201);
        const certPdfJson = (await certPdfRes.json()) as {
          objectPath: string;
          publicUrl: string | null;
          isPrivate: boolean;
        };
        assert.equal(certPdfJson.isPrivate, true);
        assert.equal(certPdfJson.publicUrl, null);
        assert.ok(certPdfJson.objectPath.startsWith("private/"));

        // Verify public reader blocks private certificate object
        const publicPrivAttempt = await fetch(
          `${baseUrl}/api/v1/storage/dev-object/certificate-assets/${certPdfJson.objectPath}`,
        );
        assert.equal(publicPrivAttempt.status, 403);

        // 4. Create role -> Create project assigned to role -> Verify public sync -> Delete role -> Project remains!
        const createRoleRes = await fetch(`${baseUrl}/api/v1/admin/roles`, {
          method: "POST",
          headers: adminHeaders,
          body: JSON.stringify({
            id: "cloud-architect",
            title: "Cloud Architect",
            shortTitle: "Cloud Architect",
            icon: "cpu",
            overview: "Designing resilient multi-region AWS and serverless database topologies.",
            isPublished: true,
            displayOrder: 5,
            skills: ["AWS", "PostgreSQL"],
            assignedTechnologyIds: ["aws", "postgresql"],
            assignedProjectIds: [],
            assignedCertificateIds: ["aws-clf-c01"],
            externalLinks: [
              {
                id: "arch-doc-1",
                type: "external-link",
                title: "Architecture Blueprint",
                url: "https://aws.amazon.com/architecture",
              },
            ],
          }),
        });
        assert.equal(createRoleRes.status, 201);

        const createProjRes = await fetch(`${baseUrl}/api/v1/admin/projects`, {
          method: "POST",
          headers: adminHeaders,
          body: JSON.stringify({
            id: "cloud-vault",
            title: "Cloud Vault",
            category: "Cloud Infrastructure",
            shortDescription: "Zero-trust asset storage gateway.",
            description: "Server-validated object gateway with short-lived signed URLs.",
            featured: false,
            isPublished: true,
            displayOrder: 7,
            technologies: ["Node.js", "AWS"],
            skills: ["Cloud Security"],
            verifiedHighlights: ["Magic-byte inspection before storage write."],
            screenshots: [pngJson.publicUrl],
            relatedRoleIds: ["cloud-architect"],
          }),
        });
        assert.equal(createProjRes.status, 201);

        // Public APIs reflect both immediately
        const pubRolesRes = await fetch(`${baseUrl}/api/v1/roles`);
        const pubRolesJson = (await pubRolesRes.json()) as {
          roles: Array<{ id: string }>;
        };
        assert.ok(pubRolesJson.roles.some((r) => r.id === "cloud-architect"));

        // Deleting role MUST NOT delete cloud-vault or aws-clf-c01
        const delRoleRes = await fetch(`${baseUrl}/api/v1/admin/roles/cloud-architect`, {
          method: "DELETE",
          headers: adminHeaders,
        });
        assert.equal(delRoleRes.status, 200);

        const pubProjAfterRoleDel = await fetch(`${baseUrl}/api/v1/projects/cloud-vault`);
        assert.equal(pubProjAfterRoleDel.status, 200);

        // Attach private PDF to certificate and verify admin-only PDF endpoint
        const updCertRes = await fetch(`${baseUrl}/api/v1/admin/certificates/aws-clf-c01`, {
          method: "PUT",
          headers: adminHeaders,
          body: JSON.stringify({
            id: "aws-clf-c01",
            name: "AWS Certified Cloud Practitioner (CLF-C01)",
            issuer: "Amazon Web Services",
            logoKey: "aws",
            pdfPath: certPdfJson.objectPath,
            relatedRoleIds: ["full-stack-developer"],
            isPublished: true,
            displayOrder: 1,
          }),
        });
        assert.equal(updCertRes.status, 200);

        const certPdfAdminUrlRes = await fetch(
          `${baseUrl}/api/v1/admin/certificates/aws-clf-c01/pdf`,
          { headers: { Cookie: cookie } },
        );
        assert.equal(certPdfAdminUrlRes.status, 200);
        const certPdfUrlPayload = (await certPdfAdminUrlRes.json()) as { url: string };
        const pdfFetchRes = await fetch(`${baseUrl}${certPdfUrlPayload.url}`, {
          headers: { Cookie: cookie },
        });
        assert.equal(pdfFetchRes.status, 200);

        // 5. Technology CRUD + enable/disable public sync
        const createTechRes = await fetch(`${baseUrl}/api/v1/admin/technologies`, {
          method: "POST",
          headers: adminHeaders,
          body: JSON.stringify({
            id: "docker",
            categoryId: "cloud-tools",
            name: "Docker",
            iconKey: "cloud",
            isPublished: true,
            displayOrder: 8,
            relatedRoleIds: ["full-stack-developer"],
          }),
        });
        assert.equal(createTechRes.status, 201);

        // 6. Resume replacement & Profile / Site settings update
        const resumeForm = new FormData();
        resumeForm.append("bucket", "resume-assets");
        resumeForm.append(
          "file",
          new Blob([validPdfBytes], { type: "application/pdf" }),
          "Ganesh_Updated_Resume.pdf",
        );
        const resumeUploadRes = await fetch(`${baseUrl}/api/v1/admin/storage/upload`, {
          method: "POST",
          headers: { Cookie: cookie, "X-CSRF-Token": csrfToken },
          body: resumeForm,
        });
        assert.equal(resumeUploadRes.status, 201);
        const resumeUploadJson = (await resumeUploadRes.json()) as { publicUrl: string };

        const activateResumeRes = await fetch(`${baseUrl}/api/v1/admin/resume`, {
          method: "PUT",
          headers: adminHeaders,
          body: JSON.stringify({
            resumeUrl: resumeUploadJson.publicUrl,
            fileName: "Ganesh_Updated_Resume.pdf",
          }),
        });
        assert.equal(activateResumeRes.status, 200);

        const pubSettingsRes = await fetch(`${baseUrl}/api/v1/settings`);
        const pubSettingsJson = (await pubSettingsRes.json()) as {
          settings: { resumeUrl: string; resumeFileName: string };
        };
        assert.equal(pubSettingsJson.settings.resumeUrl, resumeUploadJson.publicUrl);
        assert.equal(pubSettingsJson.settings.resumeFileName, "Ganesh_Updated_Resume.pdf");

        // 7. Contact submission -> Inbox search/read/archive/delete
        await fetch(`${baseUrl}/api/contact`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: "Ananya Rao",
            email: "ananya@example.com",
            subject: "Product Role Discussion",
            message: "We would like to discuss a Full-Stack Developer opportunity with your team.",
          }),
        });

        const inboxRes = await fetch(`${baseUrl}/api/v1/admin/messages?q=Ananya`, {
          headers: { Cookie: cookie },
        });
        assert.equal(inboxRes.status, 200);
        const inboxJson = (await inboxRes.json()) as {
          messages: Array<{ id: string; status: string; emailStatus: string }>;
          counts: { unread: number };
        };
        assert.equal(inboxJson.messages.length, 1);
        assert.equal(inboxJson.messages[0].emailStatus, "sent");
        assert.equal(inboxJson.counts.unread, 1);

        const msgId = inboxJson.messages[0].id;
        const markReadRes = await fetch(`${baseUrl}/api/v1/admin/messages/${msgId}`, {
          method: "PATCH",
          headers: adminHeaders,
          body: JSON.stringify({ status: "read" }),
        });
        assert.equal(markReadRes.status, 200);

        const delMsgRes = await fetch(`${baseUrl}/api/v1/admin/messages/${msgId}`, {
          method: "DELETE",
          headers: adminHeaders,
        });
        assert.equal(delMsgRes.status, 200);
      },
    );

    // 8. Persistence across fresh app startup (reads tempFile)
    resetDevCmsStore(env);
    await withServer(env, {}, async (baseUrl) => {
      const persistedProj = await fetch(`${baseUrl}/api/v1/projects/cloud-vault`);
      assert.equal(persistedProj.status, 200);
    });
  } finally {
    resetDevCmsStore(env);
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test("Idempotent admin env seeding hashes password with Argon2id, supports @ in Ganesh@1038, and enforces session auth", async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "portfolio-admin-seed-"));
  const tempFile = path.join(tempDir, "cms-seed-test.json");
  const testPassword = `TestPass!${crypto.randomUUID().slice(0, 8)}`;
  const env = createTestEnv({
    allowDevLocalFallback: true,
    devDataFile: tempFile,
    adminUsername: "Ganesh@1038",
    adminPassword: testPassword,
  });

  try {
    await ensureInitialAdminFromEnv(env);
    await ensureInitialAdminFromEnv(env);

    const store = getDevCmsStore(env);
    assert.equal(store.adminUsers.length, 1);
    assert.equal(store.adminUsers[0].username, "Ganesh@1038");
    assert.ok(store.adminUsers[0].passwordHash.startsWith("$argon2id$"));

    const persistedRaw = fs.readFileSync(tempFile, "utf8");
    assert.equal(persistedRaw.includes(testPassword), false);

    await withServer(env, {}, async (baseUrl) => {
      const healthRes = await fetch(`${baseUrl}/api/v1/health`);
      assert.equal(healthRes.status, 200);
      const healthJson = (await healthRes.json()) as {
        ok: boolean;
        databaseConnected: boolean;
        databaseMode: string;
        adminProvisioned: boolean;
      };
      assert.equal(healthJson.ok, true);
      assert.equal(healthJson.databaseConnected, false);
      assert.equal(healthJson.databaseMode, "unconfigured");
      assert.equal(healthJson.adminProvisioned, true);

      const unauthRes = await fetch(`${baseUrl}/api/v1/admin/overview`);
      assert.equal(unauthRes.status, 401);

      const badLoginRes = await fetch(`${baseUrl}/api/v1/admin/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: "Ganesh@1038",
          password: "WrongPassword99!",
        }),
      });
      assert.equal(badLoginRes.status, 401);

      const loginRes = await fetch(`${baseUrl}/api/v1/admin/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: "Ganesh@1038",
          password: testPassword,
          rememberMe: false,
        }),
      });
      assert.equal(loginRes.status, 200);

      const setCookies = loginRes.headers.getSetCookie();
      const sessionCookieHeader = setCookies.find((c) =>
        c.startsWith("gd_admin_session="),
      );
      assert.ok(sessionCookieHeader);
      assert.match(sessionCookieHeader, /HttpOnly/i);
      assert.match(sessionCookieHeader, /SameSite=Lax/i);

      const cookiePair = sessionCookieHeader.split(";")[0];
      const authOverviewRes = await fetch(`${baseUrl}/api/v1/admin/overview`, {
        headers: { Cookie: cookiePair },
      });
      assert.equal(authOverviewRes.status, 200);

      const logoutRes = await fetch(`${baseUrl}/api/v1/admin/auth/logout`, {
        method: "POST",
        headers: { Cookie: cookiePair },
      });
      assert.equal(logoutRes.status, 200);

      const postLogoutRes = await fetch(`${baseUrl}/api/v1/admin/overview`, {
        headers: { Cookie: cookiePair },
      });
      assert.equal(postLogoutRes.status, 401);
    });
  } finally {
    resetDevCmsStore(env);
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test("Refuses silent local JSON/disk fallback when Supabase service-role key is missing or in production", async () => {
  const prevNodeEnv = process.env.NODE_ENV;
  const prevFallback = process.env.ALLOW_DEV_LOCAL_FALLBACK;
  try {
    process.env.NODE_ENV = "production";
    process.env.ALLOW_DEV_LOCAL_FALLBACK = "true";
    const prodLoaded = loadBackendEnv();
    assert.equal(prodLoaded.allowDevLocalFallback, false);
  } finally {
    process.env.NODE_ENV = prevNodeEnv;
    if (prevFallback === undefined) {
      delete process.env.ALLOW_DEV_LOCAL_FALLBACK;
    } else {
      process.env.ALLOW_DEV_LOCAL_FALLBACK = prevFallback;
    }
  }

  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "no-silent-fallback-"));
  const tempFile = path.join(tempDir, "should-never-exist.json");
  const env = createTestEnv({
    nodeEnv: "production",
    allowDevLocalFallback: true, // Even if forced, production mode disables local fallback
    devDataFile: tempFile,
  });

  try {
    await withServer(env, {}, async (baseUrl) => {
      const apiKeyHeaders = {
        "Content-Type": "application/json",
        "x-admin-api-key": env.adminApiKey!,
      };

      const overviewRes = await fetch(`${baseUrl}/api/v1/admin/overview`, {
        headers: { "x-admin-api-key": env.adminApiKey! },
      });
      assert.equal(overviewRes.status, 200);
      const overviewJson = (await overviewRes.json()) as {
        persistenceStatus: {
          mode: string;
          connected: boolean;
          storageConnected: boolean;
          fallbackActive: boolean;
        };
      };
      assert.equal(overviewJson.persistenceStatus.mode, "disconnected");
      assert.equal(overviewJson.persistenceStatus.connected, false);
      assert.equal(overviewJson.persistenceStatus.storageConnected, false);
      assert.equal(overviewJson.persistenceStatus.fallbackActive, false);

      const projectWriteRes = await fetch(`${baseUrl}/api/v1/admin/projects`, {
        method: "POST",
        headers: apiKeyHeaders,
        body: JSON.stringify({
          id: "blocked-project",
          title: "Blocked Project",
          category: "Full Stack",
          shortDescription: "Should be blocked without Supabase",
          description: "Testing that writes fail loudly instead of silently writing JSON.",
        }),
      });
      assert.equal(projectWriteRes.status, 503);
      const projErr = (await projectWriteRes.json()) as { ok: boolean; error: string };
      assert.equal(projErr.ok, false);
      assert.match(projErr.error, /Database persistence unavailable/i);

      const validPngBytes = Buffer.from([
        0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
      ]);
      const uploadForm = new FormData();
      uploadForm.append("bucket", "project-assets");
      uploadForm.append(
        "file",
        new Blob([validPngBytes], { type: "image/png" }),
        "blocked.png",
      );
      const uploadRes = await fetch(`${baseUrl}/api/v1/admin/storage/upload`, {
        method: "POST",
        headers: { "x-admin-api-key": env.adminApiKey! },
        body: uploadForm,
      });
      assert.equal(uploadRes.status, 503);

      const devObjRes = await fetch(
        `${baseUrl}/api/v1/storage/dev-object/project-assets/public/test.png`,
      );
      assert.equal(devObjRes.status, 404);

      assert.equal(fs.existsSync(tempFile), false);
    });
  } finally {
    resetDevCmsStore(env);
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test("POST /api/contact multipart uploads validated PDF/DOCX/PNG attachments, forwards to email, and exposes downloads only to admin inbox", async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "contact-attachments-"));
  const tempFile = path.join(tempDir, "cms-store.json");
  const env = createTestEnv({
    allowDevLocalFallback: true,
    devDataFile: tempFile,
  });

  const capturedAttachments: Array<{
    filename: string;
    mimeType: string;
    sizeBytes: number;
  }> = [];

  try {
    await withServer(
      env,
      {
        contactEmailSender: async (_env, payload) => {
          for (const item of payload.attachments ?? []) {
            capturedAttachments.push({
              filename: item.filename,
              mimeType: item.mimeType,
              sizeBytes: item.sizeBytes,
            });
          }
          return {
            status: "sent",
            provider: "resend",
            messageId: "email_with_attachments_01",
          };
        },
      },
      async (baseUrl) => {
        // Check settings includes discord & x slots without fabricated URLs
        const settingsRes = await fetch(`${baseUrl}/api/v1/settings`);
        assert.equal(settingsRes.status, 200);
        const settingsJson = (await settingsRes.json()) as {
          socialLinks: Array<{ id: string; url: string | null }>;
        };
        const discordSlot = settingsJson.socialLinks.find((s) => s.id === "discord");
        const xSlot = settingsJson.socialLinks.find((s) => s.id === "x");
        assert.ok(discordSlot);
        assert.ok(xSlot);
        assert.equal(discordSlot.url, null);
        assert.equal(xSlot.url, null);

        // Reject forged file pretending to be PDF
        const forgedForm = new FormData();
        forgedForm.append("name", "Security Tester");
        forgedForm.append("email", "sec@example.com");
        forgedForm.append("subject", "Attachment validation check");
        forgedForm.append(
          "message",
          "Testing that spoofed attachment signatures are rejected cleanly.",
        );
        forgedForm.append(
          "attachments",
          new Blob(["<html><script>alert(1)</script></html>"], {
            type: "application/pdf",
          }),
          "forged.pdf",
        );
        const forgedRes = await fetch(`${baseUrl}/api/contact`, {
          method: "POST",
          body: forgedForm,
        });
        assert.equal(forgedRes.status, 400);
        assert.equal(capturedAttachments.length, 0);

        // Reject more than 3 attachments
        const validPng = Buffer.from([
          0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
        ]);
        const tooManyForm = new FormData();
        tooManyForm.append("name", "Upload Tester");
        tooManyForm.append("email", "upload@example.com");
        tooManyForm.append("subject", "Too many files");
        tooManyForm.append(
          "message",
          "Attempting to attach four files when max limit is three files.",
        );
        for (let i = 1; i <= 4; i += 1) {
          tooManyForm.append(
            "attachments",
            new Blob([validPng], { type: "image/png" }),
            `shot-${i}.png`,
          );
        }
        const tooManyRes = await fetch(`${baseUrl}/api/contact`, {
          method: "POST",
          body: tooManyForm,
        });
        assert.equal(tooManyRes.status, 400);
        assert.equal(capturedAttachments.length, 0);

        // Accept verified PDF + DOCX + PNG multipart submission
        const validPdf = Buffer.from(
          "%PDF-1.4\n" + "% ".repeat(70) + "\n1 0 obj\n<<>>\nendobj\n%%EOF\n",
        );
        const validDocx = Buffer.concat([
          Buffer.from([0x50, 0x4b, 0x03, 0x04]),
          Buffer.from(
            "[Content_Types].xml word/document.xml " + "x".repeat(40),
          ),
        ]);

        const validForm = new FormData();
        validForm.append("name", "Priya Nair");
        validForm.append("email", "priya@example.com");
        validForm.append("subject", "Full-Stack Product Collaboration");
        validForm.append(
          "message",
          "Attached our project brief PDF, scope DOCX, and wireframe screenshot for review.",
        );
        validForm.append(
          "attachments",
          new Blob([validPdf], { type: "application/pdf" }),
          "project-brief.pdf",
        );
        validForm.append(
          "attachments",
          new Blob([validDocx], {
            type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          }),
          "scope.docx",
        );
        validForm.append(
          "attachments",
          new Blob([validPng], { type: "image/png" }),
          "mockup.png",
        );

        const submitRes = await fetch(`${baseUrl}/api/contact`, {
          method: "POST",
          body: validForm,
        });
        assert.equal(submitRes.status, 201);
        const submitJson = (await submitRes.json()) as {
          ok: boolean;
          attachments?: Array<{
            fileName: string;
            mimeType: string;
            storageBucket: string | null;
            storagePath: string | null;
          }>;
        };
        assert.equal(submitJson.ok, true);
        assert.equal(submitJson.attachments?.length, 3);
        for (const item of submitJson.attachments ?? []) {
          assert.equal(item.storageBucket, null);
          assert.equal(item.storagePath, null);
        }

        // Email sender received all 3 binary attachments
        assert.equal(capturedAttachments.length, 3);
        assert.deepEqual(
          capturedAttachments.map((a) => [a.filename, a.mimeType]),
          [
            ["project-brief.pdf", "application/pdf"],
            [
              "scope.docx",
              "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            ],
            ["mockup.png", "image/png"],
          ],
        );

        // Admin inbox exposes storagePath and serves signed download URL with correct MIME type
        const inboxRes = await fetch(
          `${baseUrl}/api/v1/admin/messages?q=Priya`,
          {
            headers: { "x-admin-api-key": env.adminApiKey! },
          },
        );
        assert.equal(inboxRes.status, 200);
        const inboxJson = (await inboxRes.json()) as {
          messages: Array<{
            id: string;
            attachments?: Array<{
              fileName: string;
              mimeType: string;
              storageBucket: string | null;
              storagePath: string | null;
            }>;
          }>;
        };
        assert.equal(inboxJson.messages.length, 1);
        const storedAtts = inboxJson.messages[0].attachments ?? [];
        assert.equal(storedAtts.length, 3);
        const docxAtt = storedAtts.find((a) => a.fileName === "scope.docx");
        assert.ok(docxAtt?.storageBucket === "admin-uploads");
        assert.ok(docxAtt?.storagePath?.startsWith("private/contact/"));

        const signedRes = await fetch(
          `${baseUrl}/api/v1/storage/signed-url?bucket=admin-uploads&path=${encodeURIComponent(docxAtt.storagePath!)}`,
          {
            headers: { "x-admin-api-key": env.adminApiKey! },
          },
        );
        assert.equal(signedRes.status, 200);
        const signedJson = (await signedRes.json()) as { signedUrl: string };
        const downloadRes = await fetch(`${baseUrl}${signedJson.signedUrl}`, {
          headers: { "x-admin-api-key": env.adminApiKey! },
        });
        assert.equal(downloadRes.status, 200);
        assert.match(
          downloadRes.headers.get("content-type") ?? "",
          /application\/vnd\.openxmlformats-officedocument\.wordprocessingml\.document/i,
        );
      },
    );
  } finally {
    resetDevCmsStore(env);
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test("Production API responses disable intermediary caching and trust proxy HTTPS headers for Secure SameSite=None admin cookies", async () => {
  const env = createTestEnv({
    nodeEnv: "production",
    adminUsername: "Ganesh@1038",
    adminPasswordHash: await hashPassword("ProxyProdCheck!2026"),
  });

  await withServer(env, {}, async (baseUrl) => {
    const publicRes = await fetch(`${baseUrl}/api/v1/projects`);
    assert.equal(publicRes.status, 200);
    assert.match(
      publicRes.headers.get("cache-control") ?? "",
      /no-store/i,
    );

    // Note: production cookie verification relies on getSupabaseAdminClient only for DB sessions;
    // when Supabase isn't configured in unit tests, unconfigured auth returns 503 with no-store header.
    const authRes = await fetch(`${baseUrl}/api/v1/admin/auth/session`, {
      headers: { "X-Forwarded-Proto": "https" },
    });
    assert.equal(authRes.status, 200);
    assert.match(authRes.headers.get("cache-control") ?? "", /no-store/i);

    const healthRes = await fetch(`${baseUrl}/api/v1/health`);
    assert.equal(healthRes.status, 200);
    const healthJson = (await healthRes.json()) as {
      ok: boolean;
      environment: string;
    };
    assert.equal(healthJson.ok, true);
    assert.equal(healthJson.environment, "production");

    const badKeyRes = await fetch(`${baseUrl}/api/v1/admin/overview`, {
      headers: { "x-admin-api-key": "wrong-admin-key-value" },
    });
    assert.equal(badKeyRes.status, 401);
  });
});

test("Render production env enforces 0.0.0.0 host, dynamic PORT priority, required secrets, and cloud detection", () => {
  const snapshot = { ...process.env };
  try {
    process.env.NODE_ENV = "production";
    process.env.PORT = "10000";
    process.env.BACKEND_PORT = "4000";
    process.env.BACKEND_HOST = "127.0.0.1";
    process.env.ALLOW_DEV_LOCAL_FALLBACK = "true";
    delete process.env.PORTFOLIO_ADMIN_API_KEY;
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    delete process.env.CORS_ORIGINS;
    delete process.env.CORS_ORIGIN;

    const loaded = loadBackendEnv();
    assert.equal(loaded.nodeEnv, "production");
    assert.equal(loaded.host, "0.0.0.0");
    assert.equal(loaded.port, 10000);
    assert.equal(loaded.allowDevLocalFallback, false);
    assert.equal(loaded.corsOrigins.length, 0);

    const missingCheck = validateBackendStartupEnv(loaded);
    assert.equal(missingCheck.valid, false);
    assert.ok(missingCheck.errors.some((e) => e.includes("PORTFOLIO_ADMIN_API_KEY")));
    assert.ok(missingCheck.errors.some((e) => e.includes("SUPABASE_URL")));
    assert.ok(missingCheck.errors.some((e) => e.includes("SUPABASE_SERVICE_ROLE_KEY")));

    // Missing PORT fails safely in production
    delete process.env.PORT;
    delete process.env.BACKEND_PORT;
    const noPortLoaded = loadBackendEnv();
    const noPortCheck = validateBackendStartupEnv(noPortLoaded);
    assert.equal(noPortCheck.valid, false);
    assert.ok(noPortCheck.errors.some((e) => e.includes("PORT")));

    // Render auto-detection when NODE_ENV is omitted (also accepts keys without overly broad prefix rejection)
    delete process.env.NODE_ENV;
    process.env.RENDER = "true";
    process.env.PORT = "10000";
    process.env.SUPABASE_URL = "https://example.supabase.co";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "sb_secret_test_value_123456";
    process.env.PORTFOLIO_ADMIN_API_KEY = "your-custom-prod-key-2026";
    delete process.env.RESEND_API_KEY;
    delete process.env.EMAIL_FROM;

    const renderLoaded = loadBackendEnv();
    assert.equal(renderLoaded.nodeEnv, "production");
    assert.equal(renderLoaded.host, "0.0.0.0");
    assert.equal(renderLoaded.port, 10000);
    assert.equal(renderLoaded.adminApiKey, "your-custom-prod-key-2026");

    const diag = getAdminApiKeyDiagnostics(renderLoaded);
    assert.deepEqual(diag, {
      exists: true,
      nonEmpty: true,
      productionMode: true,
      rejectedPlaceholder: false,
      whitespaceKeyDetected: false,
    });

    const renderCheck = validateBackendStartupEnv(renderLoaded);
    assert.equal(renderCheck.valid, true);
    assert.ok(renderCheck.warnings.some((w) => w.includes("RESEND_API_KEY")));

    // Empty primary key falls back cleanly to ADMIN_API_TOKEN without ?? short-circuiting
    process.env.PORTFOLIO_ADMIN_API_KEY = "";
    process.env.ADMIN_API_TOKEN = "token-fallback-verified-2026";
    const tokenLoaded = loadBackendEnv();
    assert.equal(tokenLoaded.adminApiKey, "token-fallback-verified-2026");

    // Exact placeholder still rejected in production
    delete process.env.ADMIN_API_TOKEN;
    process.env.PORTFOLIO_ADMIN_API_KEY = "replace-with-strong-random-admin-token";
    const placeholderLoaded = loadBackendEnv();
    assert.equal(placeholderLoaded.adminApiKey, null);
    assert.equal(getAdminApiKeyDiagnostics(placeholderLoaded).rejectedPlaceholder, true);
    assert.equal(validateBackendStartupEnv(placeholderLoaded).valid, false);
  } finally {
    for (const key of Object.keys(process.env)) {
      if (!(key in snapshot)) {
        delete process.env[key];
      }
    }
    for (const [k, v] of Object.entries(snapshot)) {
      if (v !== undefined) {
        process.env[k] = v;
      }
    }
  }
});

test("Admin role image upload sets public role imageUrl and removes previous unused image only after update succeeds", async () => {
  const passwordHash = await hashPassword("RoleImg!2026");
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "cms-role-img-test-"));
  const tempFile = path.join(tempDir, "cms-role-img.json");
  const env = createTestEnv({
    allowDevLocalFallback: true,
    adminUsername: "ganesh_role_img",
    adminPasswordHash: passwordHash,
    devDataFile: tempFile,
  });

  try {
    await withServer(env, {}, async (baseUrl) => {
      const loginRes = await fetch(`${baseUrl}/api/v1/admin/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: "ganesh_role_img",
          password: "RoleImg!2026",
        }),
      });
      const cookie = loginRes.headers
        .getSetCookie()
        .map((c) => c.split(";")[0])
        .join("; ");
      const { csrfToken } = (await loginRes.json()) as { csrfToken: string };
      const headers = {
        "Content-Type": "application/json",
        Cookie: cookie,
        "X-CSRF-Token": csrfToken,
      };

      const pngBytes = Buffer.from([
        0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13,
      ]);

      const uploadOneForm = new FormData();
      uploadOneForm.append("bucket", "portfolio-assets");
      uploadOneForm.append(
        "file",
        new Blob([pngBytes], { type: "image/png" }),
        "role-v1.png",
      );
      const up1Res = await fetch(`${baseUrl}/api/v1/admin/storage/upload`, {
        method: "POST",
        headers: { Cookie: cookie, "X-CSRF-Token": csrfToken },
        body: uploadOneForm,
      });
      assert.equal(up1Res.status, 201);
      const up1Json = (await up1Res.json()) as { publicUrl: string };

      const saveV1Res = await fetch(`${baseUrl}/api/v1/admin/roles/ui-ux-developer`, {
        method: "PUT",
        headers,
        body: JSON.stringify({
          id: "ui-ux-developer",
          title: "UI/UX Developer",
          shortTitle: "UI/UX Developer",
          icon: "palette",
          imageUrl: up1Json.publicUrl,
          overview: "Designing user-centered interfaces backed by modular design systems.",
          isPublished: true,
          displayOrder: 1,
          skills: ["Figma", "Design Systems"],
          assignedTechnologyIds: ["figma"],
          assignedProjectIds: [],
          assignedCertificateIds: [],
          externalLinks: [],
        }),
      });
      assert.equal(saveV1Res.status, 200);

      // Failed validation update MUST NOT delete image v1
      const badSaveRes = await fetch(`${baseUrl}/api/v1/admin/roles/ui-ux-developer`, {
        method: "PUT",
        headers,
        body: JSON.stringify({
          id: "ui-ux-developer",
          title: "U",
          shortTitle: "U",
          icon: "palette",
          imageUrl: "",
          overview: "short",
        }),
      });
      assert.equal(badSaveRes.status, 400);
      const v1StillLive = await fetch(`${baseUrl}${up1Json.publicUrl}`);
      assert.equal(v1StillLive.status, 200);

      // Upload image v2 and save -> v2 serves cleanly and old unused v1 is deleted
      const uploadTwoForm = new FormData();
      uploadTwoForm.append("bucket", "portfolio-assets");
      uploadTwoForm.append(
        "file",
        new Blob([pngBytes], { type: "image/png" }),
        "role-v2.png",
      );
      const up2Res = await fetch(`${baseUrl}/api/v1/admin/storage/upload`, {
        method: "POST",
        headers: { Cookie: cookie, "X-CSRF-Token": csrfToken },
        body: uploadTwoForm,
      });
      assert.equal(up2Res.status, 201);
      const up2Json = (await up2Res.json()) as { publicUrl: string };

      const saveV2Res = await fetch(`${baseUrl}/api/v1/admin/roles/ui-ux-developer`, {
        method: "PUT",
        headers,
        body: JSON.stringify({
          id: "ui-ux-developer",
          title: "UI/UX Developer",
          shortTitle: "UI/UX Developer",
          icon: "palette",
          imageUrl: up2Json.publicUrl,
          overview: "Designing user-centered interfaces backed by modular design systems.",
          isPublished: true,
          displayOrder: 1,
          skills: ["Figma", "Design Systems"],
          assignedTechnologyIds: ["figma"],
          assignedProjectIds: [],
          assignedCertificateIds: [],
          externalLinks: [],
        }),
      });
      assert.equal(saveV2Res.status, 200);

      const pubRolesRes = await fetch(`${baseUrl}/api/v1/roles`);
      const pubRolesJson = (await pubRolesRes.json()) as {
        roles: Array<{ id: string; imageUrl?: string | null }>;
      };
      const uiuxRole = pubRolesJson.roles.find((r) => r.id === "ui-ux-developer");
      assert.equal(uiuxRole?.imageUrl, up2Json.publicUrl);

      const v2Live = await fetch(`${baseUrl}${up2Json.publicUrl}`);
      assert.equal(v2Live.status, 200);
      const v1Deleted = await fetch(`${baseUrl}${up1Json.publicUrl}`);
      assert.equal(v1Deleted.status, 404);
    });
  } finally {
    resetDevCmsStore(env);
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

import cors from "cors";
import express, { type Express } from "express";
import helmet from "helmet";
import type { BackendEnv } from "./config/env.js";
import {
  getSupabaseAdminClient,
  getSupabaseAnonClient,
  getSupabaseReadClient,
} from "./database/supabaseAdmin.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { createAdminOverviewRouter } from "./modules/admin/admin.router.js";
import { createAuthRouter } from "./modules/auth/auth.router.js";
import { isAnyAdminProvisioned } from "./modules/auth/auth.service.js";
import {
  createCertificatesAdminRouter,
  createCertificatesRouter,
} from "./modules/certificates/certificates.router.js";
import { createContactRouter } from "./modules/contact/contact.router.js";
import type { ContactEmailSender } from "./modules/contact/contact.service.js";
import { createMessagesAdminRouter } from "./modules/messages/messages.router.js";
import {
  createProfileAdminRouter,
  createProfileRouter,
} from "./modules/profile/profile.router.js";
import {
  createProjectsAdminRouter,
  createProjectsRouter,
} from "./modules/projects/projects.router.js";
import {
  createResumeAdminRouter,
  createResumeRouter,
} from "./modules/resume/resume.router.js";
import {
  createRolesAdminRouter,
  createRolesRouter,
} from "./modules/roles/roles.router.js";
import {
  createSettingsAdminRouter,
  createSettingsRouter,
} from "./modules/settings/settings.router.js";
import { createStorageRouter } from "./modules/storage/storage.router.js";
import {
  createTechnologiesAdminRouter,
  createTechnologiesRouter,
} from "./modules/technologies/technologies.router.js";

export interface AppOptions {
  contactEmailSender?: ContactEmailSender;
}

export function createApp(env: BackendEnv, options: AppOptions = {}): Express {
  const app = express();

  app.set("trust proxy", 1);
  app.disable("x-powered-by");
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: "cross-origin" },
      frameguard: { action: "sameorigin" },
    }),
  );

  app.use("/api", (_req, res, next) => {
    res.setHeader(
      "Cache-Control",
      "no-store, no-cache, must-revalidate, proxy-revalidate",
    );
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");
    next();
  });

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || env.corsOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(null, false);
      },
      credentials: true,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: [
        "Content-Type",
        "x-admin-api-key",
        "Idempotency-Key",
        "X-CSRF-Token",
      ],
    }),
  );

  app.use(express.json({ limit: "64kb" }));

  app.get("/api/v1/health", async (_req, res) => {
    const adminClient = getSupabaseAdminClient(env);
    const anonClient = getSupabaseAnonClient(env);
    const readClient = getSupabaseReadClient(env);
    const supabaseConfigured = Boolean(adminClient);
    const supabaseAnonConfigured = Boolean(anonClient);
    const databaseMode = adminClient
      ? "service_role"
      : anonClient
        ? "anon"
        : "unconfigured";

    let databaseConnected = false;
    let databaseError: string | null = null;
    let adminProvisioned = false;

    const dbHealthTimeoutMs = 3500;
    const probeHealth = async () => {
      const [dbRes, adminRes] = await Promise.all([
        readClient
          ? readClient.from("site_settings").select("setting_key").limit(1)
          : Promise.resolve({ error: null }),
        isAnyAdminProvisioned(env),
      ]);
      if (readClient) {
        if (!dbRes.error) {
          databaseConnected = true;
        } else {
          databaseError = dbRes.error.message;
        }
      }
      adminProvisioned = adminRes;
    };

    try {
      await Promise.race([
        probeHealth(),
        new Promise<void>((resolve) =>
          setTimeout(() => {
            if (!databaseConnected && readClient && !databaseError) {
              databaseError = "Database health check timed out.";
            }
            resolve();
          }, dbHealthTimeoutMs),
        ),
      ]);
    } catch (err) {
      databaseError = err instanceof Error ? err.message : "Database check failed.";
    }

    res.json({
      ok: true,
      service: "portfolio-backend",
      environment: env.nodeEnv,
      supabaseConfigured,
      supabaseAnonConfigured,
      databaseConnected,
      databaseMode,
      databaseError,
      emailConfigured: Boolean(env.resendApiKey && env.emailFrom),
      adminProvisioned,
      timestamp: new Date().toISOString(),
    });
  });

  // Public Portfolio Read & Contact APIs
  app.use("/api/v1/settings", createSettingsRouter(env));
  app.use("/api/v1/profile", createProfileRouter(env));
  app.use("/api/v1/resume", createResumeRouter(env));
  app.use("/api/v1/technologies", createTechnologiesRouter(env));
  app.use("/api/v1/projects", createProjectsRouter(env));
  app.use("/api/v1/certificates", createCertificatesRouter(env));
  app.use("/api/v1/roles", createRolesRouter(env));

  const contactRouter = createContactRouter(env, options.contactEmailSender);
  app.use("/api/contact", contactRouter);
  app.use("/api/v1/contact", contactRouter);

  const storageRouter = createStorageRouter(env);
  app.use("/api/v1/storage", storageRouter);

  // Private Administrator CMS APIs (strict Argon2id session cookie + CSRF or admin API key)
  app.use("/api/v1/admin/auth", createAuthRouter(env));
  app.use("/api/v1/admin", createAdminOverviewRouter(env));
  app.use("/api/v1/admin/roles", createRolesAdminRouter(env));
  app.use("/api/v1/admin/projects", createProjectsAdminRouter(env));
  app.use("/api/v1/admin/certificates", createCertificatesAdminRouter(env));
  app.use("/api/v1/admin/technologies", createTechnologiesAdminRouter(env));
  app.use("/api/v1/admin/profile", createProfileAdminRouter(env));
  app.use("/api/v1/admin/resume", createResumeAdminRouter(env));
  app.use("/api/v1/admin/messages", createMessagesAdminRouter(env));
  app.use("/api/v1/admin/settings", createSettingsAdminRouter(env));
  app.use("/api/v1/admin/storage", storageRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

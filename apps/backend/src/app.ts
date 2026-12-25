import cors from "cors";
import express, { type Express } from "express";
import helmet from "helmet";
import type { BackendEnv } from "./config/env.js";
import { getSupabaseAdminClient } from "./database/supabaseAdmin.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { createCertificatesRouter } from "./modules/certificates/certificates.router.js";
import { createContactRouter } from "./modules/contact/contact.router.js";
import type { NotificationSenders } from "./modules/contact/contact.service.js";
import { createProjectsRouter } from "./modules/projects/projects.router.js";
import { createRolesRouter } from "./modules/roles/roles.router.js";
import { createSettingsRouter } from "./modules/settings/settings.router.js";
import { createStorageRouter } from "./modules/storage/storage.router.js";
import { createTechnologiesRouter } from "./modules/technologies/technologies.router.js";

export interface AppOptions {
  contactSenders?: NotificationSenders;
}

export function createApp(env: BackendEnv, options: AppOptions = {}): Express {
  const app = express();

  app.disable("x-powered-by");
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: "cross-origin" },
    }),
  );

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || env.corsOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(null, false);
      },
      methods: ["GET", "POST", "OPTIONS"],
      allowedHeaders: ["Content-Type", "x-admin-api-key", "Idempotency-Key"],
    }),
  );

  app.use(express.json({ limit: "32kb" }));

  app.get("/api/v1/health", (_req, res) => {
    const supabaseConfigured = Boolean(getSupabaseAdminClient(env));
    res.json({
      ok: true,
      service: "portfolio-backend",
      supabaseConfigured,
      emailConfigured: Boolean(env.resendApiKey && env.emailFrom),
      whatsappConfigured: Boolean(
        env.whatsappAccessToken &&
          env.whatsappPhoneNumberId &&
          env.whatsappRecipientNumber &&
          env.whatsappTemplateName,
      ),
      timestamp: new Date().toISOString(),
    });
  });

  app.use("/api/v1/settings", createSettingsRouter(env));
  app.use("/api/v1/technologies", createTechnologiesRouter(env));
  app.use("/api/v1/projects", createProjectsRouter(env));
  app.use("/api/v1/certificates", createCertificatesRouter(env));
  app.use("/api/v1/roles", createRolesRouter(env));

  // Mount contact module on both /api/contact and /api/v1/contact
  const contactRouter = createContactRouter(env, options.contactSenders);
  app.use("/api/contact", contactRouter);
  app.use("/api/v1/contact", contactRouter);

  app.use("/api/v1/storage", createStorageRouter(env));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

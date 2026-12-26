import { Router } from "express";
import type { BackendEnv } from "../../config/env.js";
import { createAdminAuthMiddleware } from "../../middleware/adminAuth.js";
import {
  getPortfolioSettings,
  updateAdminSiteSettings,
} from "./settings.service.js";

export function createSettingsRouter(env: BackendEnv): Router {
  const router = Router();

  router.get("/", async (_req, res, next) => {
    try {
      const payload = await getPortfolioSettings(env, false);
      res.json(payload);
    } catch (err) {
      next(err);
    }
  });

  return router;
}

export function createSettingsAdminRouter(env: BackendEnv): Router {
  const router = Router();
  const requireAdmin = createAdminAuthMiddleware(env);
  router.use(requireAdmin);

  router.get("/", async (_req, res, next) => {
    try {
      const payload = await getPortfolioSettings(env, true);
      res.json(payload);
    } catch (err) {
      next(err);
    }
  });

  router.put("/", async (req, res, next) => {
    try {
      const payload = await updateAdminSiteSettings(
        env,
        req.body,
        req.adminContext?.user.username ?? "admin",
      );
      res.json({ ok: true, ...payload });
    } catch (err) {
      next(err);
    }
  });

  return router;
}

import { Router } from "express";
import type { BackendEnv } from "../../config/env.js";
import { createAdminAuthMiddleware } from "../../middleware/adminAuth.js";
import { listRecentAdminActivity } from "../../services/activityLog.service.js";
import { getAdminOverview } from "./admin.service.js";

export function createAdminOverviewRouter(env: BackendEnv): Router {
  const router = Router();
  const requireAdmin = createAdminAuthMiddleware(env);

  router.get("/overview", requireAdmin, async (_req, res, next) => {
    try {
      const overview = await getAdminOverview(env);
      res.json(overview);
    } catch (err) {
      next(err);
    }
  });

  router.get("/activity", requireAdmin, async (_req, res, next) => {
    try {
      const logs = await listRecentAdminActivity(env, 40);
      res.json({ logs });
    } catch (err) {
      next(err);
    }
  });

  return router;
}

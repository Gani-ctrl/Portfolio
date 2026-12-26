import { Router } from "express";
import type { BackendEnv } from "../../config/env.js";
import { createAdminAuthMiddleware } from "../../middleware/adminAuth.js";
import { getPortfolioProfile, updatePortfolioProfile } from "./profile.service.js";

export function createProfileRouter(env: BackendEnv): Router {
  const router = Router();

  router.get("/", async (_req, res, next) => {
    try {
      const result = await getPortfolioProfile(env);
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  return router;
}

export function createProfileAdminRouter(env: BackendEnv): Router {
  const router = Router();
  const requireAdmin = createAdminAuthMiddleware(env);
  router.use(requireAdmin);

  router.get("/", async (_req, res, next) => {
    try {
      const result = await getPortfolioProfile(env);
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  router.put("/", async (req, res, next) => {
    try {
      const profile = await updatePortfolioProfile(
        env,
        req.body,
        req.adminContext?.user.username ?? "admin",
      );
      res.json({ ok: true, profile });
    } catch (err) {
      next(err);
    }
  });

  return router;
}

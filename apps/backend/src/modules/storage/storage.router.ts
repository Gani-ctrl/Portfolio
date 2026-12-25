import { Router } from "express";
import type { BackendEnv } from "../../config/env.js";
import { createAdminAuthMiddleware } from "../../middleware/adminAuth.js";
import { createSignedPortfolioUploadUrl } from "./storage.service.js";

export function createStorageRouter(env: BackendEnv): Router {
  const router = Router();
  const requireAdmin = createAdminAuthMiddleware(env);

  router.post("/signed-upload", requireAdmin, async (req, res, next) => {
    try {
      const signed = await createSignedPortfolioUploadUrl(env, req.body);
      res.status(201).json({ ok: true, ...signed });
    } catch (err) {
      next(err);
    }
  });

  return router;
}

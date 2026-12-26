import { Router } from "express";
import type { BackendEnv } from "../../config/env.js";
import { createAdminAuthMiddleware } from "../../middleware/adminAuth.js";
import { getActiveResume, setActiveResume } from "./resume.service.js";

export function createResumeRouter(env: BackendEnv): Router {
  const router = Router();

  router.get("/active", async (_req, res, next) => {
    try {
      const resume = await getActiveResume(env);
      res.json(resume);
    } catch (err) {
      next(err);
    }
  });

  return router;
}

export function createResumeAdminRouter(env: BackendEnv): Router {
  const router = Router();
  const requireAdmin = createAdminAuthMiddleware(env);
  router.use(requireAdmin);

  router.get("/", async (_req, res, next) => {
    try {
      const resume = await getActiveResume(env);
      res.json(resume);
    } catch (err) {
      next(err);
    }
  });

  router.put("/", async (req, res, next) => {
    try {
      const resume = await setActiveResume(
        env,
        req.body,
        req.adminContext?.user.username ?? "admin",
      );
      res.json({ ok: true, resume });
    } catch (err) {
      next(err);
    }
  });

  return router;
}

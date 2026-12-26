import { Router } from "express";
import type { BackendEnv } from "../../config/env.js";
import { createAdminAuthMiddleware } from "../../middleware/adminAuth.js";
import {
  deleteAdminTechnology,
  listAdminTechCategories,
  upsertAdminTechnology,
} from "./technologies.admin.service.js";
import { listTechCategories } from "./technologies.service.js";

export function createTechnologiesRouter(env: BackendEnv): Router {
  const router = Router();

  router.get("/", async (_req, res, next) => {
    try {
      const payload = await listTechCategories(env);
      res.json(payload);
    } catch (err) {
      next(err);
    }
  });

  return router;
}

export function createTechnologiesAdminRouter(env: BackendEnv): Router {
  const router = Router();
  const requireAdmin = createAdminAuthMiddleware(env);
  router.use(requireAdmin);

  router.get("/", async (_req, res, next) => {
    try {
      const result = await listAdminTechCategories(env);
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post("/", async (req, res, next) => {
    try {
      const item = await upsertAdminTechnology(
        env,
        req.body,
        req.adminContext?.user.username ?? "admin",
      );
      res.status(201).json({ ok: true, technology: item });
    } catch (err) {
      next(err);
    }
  });

  router.put("/:slug", async (req, res, next) => {
    try {
      const item = await upsertAdminTechnology(
        env,
        req.body,
        req.adminContext?.user.username ?? "admin",
        String(req.params.slug),
      );
      res.json({ ok: true, technology: item });
    } catch (err) {
      next(err);
    }
  });

  router.delete("/:slug", async (req, res, next) => {
    try {
      await deleteAdminTechnology(
        env,
        String(req.params.slug),
        req.adminContext?.user.username ?? "admin",
      );
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  return router;
}

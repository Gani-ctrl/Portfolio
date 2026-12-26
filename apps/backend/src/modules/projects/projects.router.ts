import { Router } from "express";
import type { BackendEnv } from "../../config/env.js";
import { createAdminAuthMiddleware } from "../../middleware/adminAuth.js";
import { HttpError } from "../../middleware/errorHandler.js";
import {
  deleteAdminProject,
  listAdminProjects,
  upsertAdminProject,
} from "./projects.admin.service.js";
import { getProjectBySlug, listProjects } from "./projects.service.js";

export function createProjectsRouter(env: BackendEnv): Router {
  const router = Router();

  router.get("/", async (req, res, next) => {
    try {
      const payload = await listProjects(env);
      const featuredOnly = req.query.featured === "true";
      res.json({
        ...payload,
        projects: featuredOnly
          ? payload.projects.filter((project) => project.featured)
          : payload.projects,
      });
    } catch (err) {
      next(err);
    }
  });

  router.get("/:slug", async (req, res, next) => {
    try {
      const project = await getProjectBySlug(env, req.params.slug);
      if (!project) {
        throw new HttpError(404, `Project '${req.params.slug}' was not found.`);
      }
      res.json({ project });
    } catch (err) {
      next(err);
    }
  });

  return router;
}

export function createProjectsAdminRouter(env: BackendEnv): Router {
  const router = Router();
  const requireAdmin = createAdminAuthMiddleware(env);
  router.use(requireAdmin);

  router.get("/", async (_req, res, next) => {
    try {
      const result = await listAdminProjects(env);
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post("/", async (req, res, next) => {
    try {
      const project = await upsertAdminProject(
        env,
        req.body,
        req.adminContext?.user.username ?? "admin",
      );
      res.status(201).json({ ok: true, project });
    } catch (err) {
      next(err);
    }
  });

  router.put("/:slug", async (req, res, next) => {
    try {
      const project = await upsertAdminProject(
        env,
        req.body,
        req.adminContext?.user.username ?? "admin",
        String(req.params.slug),
      );
      res.json({ ok: true, project });
    } catch (err) {
      next(err);
    }
  });

  router.delete("/:slug", async (req, res, next) => {
    try {
      await deleteAdminProject(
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

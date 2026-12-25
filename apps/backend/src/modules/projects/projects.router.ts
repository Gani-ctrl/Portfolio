import { Router } from "express";
import type { BackendEnv } from "../../config/env.js";
import { HttpError } from "../../middleware/errorHandler.js";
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

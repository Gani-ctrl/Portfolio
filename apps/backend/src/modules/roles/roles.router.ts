import { Router } from "express";
import type { BackendEnv } from "../../config/env.js";
import { HttpError } from "../../middleware/errorHandler.js";
import { listRolesWithResources } from "./roles.service.js";

export function createRolesRouter(env: BackendEnv): Router {
  const router = Router();

  router.get("/", async (_req, res, next) => {
    try {
      const payload = await listRolesWithResources(env);
      res.json(payload);
    } catch (err) {
      next(err);
    }
  });

  router.get("/:slug", async (req, res, next) => {
    try {
      const payload = await listRolesWithResources(env);
      const role = payload.roles.find((r) => r.id === req.params.slug);
      if (!role) {
        throw new HttpError(404, `Role '${req.params.slug}' was not found.`);
      }
      const resources = payload.resources.filter((resItem) =>
        resItem.roleIds.includes(role.id),
      );
      res.json({ role, resources, source: payload.source });
    } catch (err) {
      next(err);
    }
  });

  return router;
}

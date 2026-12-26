import { Router } from "express";
import type { BackendEnv } from "../../config/env.js";
import { createAdminAuthMiddleware } from "../../middleware/adminAuth.js";
import { HttpError } from "../../middleware/errorHandler.js";
import {
  deleteAdminRole,
  listAdminRoles,
  upsertAdminRole,
} from "./roles.admin.service.js";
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

export function createRolesAdminRouter(env: BackendEnv): Router {
  const router = Router();
  const requireAdmin = createAdminAuthMiddleware(env);
  router.use(requireAdmin);

  router.get("/", async (_req, res, next) => {
    try {
      const result = await listAdminRoles(env);
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post("/", async (req, res, next) => {
    try {
      const role = await upsertAdminRole(
        env,
        req.body,
        req.adminContext?.user.username ?? "admin",
      );
      res.status(201).json({ ok: true, role });
    } catch (err) {
      next(err);
    }
  });

  router.put("/:slug", async (req, res, next) => {
    try {
      const role = await upsertAdminRole(
        env,
        req.body,
        req.adminContext?.user.username ?? "admin",
        String(req.params.slug),
      );
      res.json({ ok: true, role });
    } catch (err) {
      next(err);
    }
  });

  router.delete("/:slug", async (req, res, next) => {
    try {
      await deleteAdminRole(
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

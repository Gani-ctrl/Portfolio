import { Router } from "express";
import type { BackendEnv } from "../../config/env.js";
import { createAdminAuthMiddleware } from "../../middleware/adminAuth.js";
import {
  deleteAdminCertificate,
  getCertificatePrivatePdfUrl,
  listAdminCertificates,
  upsertAdminCertificate,
} from "./certificates.admin.service.js";
import { listCertificates } from "./certificates.service.js";

export function createCertificatesRouter(env: BackendEnv): Router {
  const router = Router();

  router.get("/", async (_req, res, next) => {
    try {
      const payload = await listCertificates(env);
      res.json(payload);
    } catch (err) {
      next(err);
    }
  });

  return router;
}

export function createCertificatesAdminRouter(env: BackendEnv): Router {
  const router = Router();
  const requireAdmin = createAdminAuthMiddleware(env);
  router.use(requireAdmin);

  router.get("/", async (_req, res, next) => {
    try {
      const result = await listAdminCertificates(env);
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post("/", async (req, res, next) => {
    try {
      const certificate = await upsertAdminCertificate(
        env,
        req.body,
        req.adminContext?.user.username ?? "admin",
      );
      res.status(201).json({ ok: true, certificate });
    } catch (err) {
      next(err);
    }
  });

  router.put("/:slug", async (req, res, next) => {
    try {
      const certificate = await upsertAdminCertificate(
        env,
        req.body,
        req.adminContext?.user.username ?? "admin",
        String(req.params.slug),
      );
      res.json({ ok: true, certificate });
    } catch (err) {
      next(err);
    }
  });

  router.get("/:slug/pdf", async (req, res, next) => {
    try {
      const url = await getCertificatePrivatePdfUrl(env, String(req.params.slug));
      res.json({ ok: true, url });
    } catch (err) {
      next(err);
    }
  });

  router.delete("/:slug", async (req, res, next) => {
    try {
      await deleteAdminCertificate(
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

import { Router } from "express";
import type { BackendEnv } from "../../config/env.js";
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

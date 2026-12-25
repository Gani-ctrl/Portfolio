import { Router } from "express";
import type { BackendEnv } from "../../config/env.js";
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

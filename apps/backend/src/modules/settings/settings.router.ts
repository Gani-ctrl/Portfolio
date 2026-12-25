import { Router } from "express";
import type { BackendEnv } from "../../config/env.js";
import { getPortfolioSettings } from "./settings.service.js";

export function createSettingsRouter(env: BackendEnv): Router {
  const router = Router();

  router.get("/", async (_req, res, next) => {
    try {
      const payload = await getPortfolioSettings(env);
      res.json(payload);
    } catch (err) {
      next(err);
    }
  });

  return router;
}

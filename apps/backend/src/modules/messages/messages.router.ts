import type { AdminMessageStatus } from "@portfolio/shared-types";
import { Router } from "express";
import type { BackendEnv } from "../../config/env.js";
import { createAdminAuthMiddleware } from "../../middleware/adminAuth.js";
import {
  deleteAdminMessage,
  listAdminMessages,
  updateAdminMessageStatus,
} from "./messages.service.js";

export function createMessagesAdminRouter(env: BackendEnv): Router {
  const router = Router();
  const requireAdmin = createAdminAuthMiddleware(env);
  router.use(requireAdmin);

  router.get("/", async (req, res, next) => {
    try {
      const q = typeof req.query.q === "string" ? req.query.q : undefined;
      const statusRaw = typeof req.query.status === "string" ? req.query.status : "all";
      const status = (
        ["all", "new", "read", "replied", "archived"].includes(statusRaw)
          ? statusRaw
          : "all"
      ) as "all" | AdminMessageStatus;
      const sort = req.query.sort === "oldest" ? "oldest" : "newest";

      const result = await listAdminMessages(env, { q, status, sort });
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  router.patch("/:id", async (req, res, next) => {
    try {
      const message = await updateAdminMessageStatus(
        env,
        String(req.params.id),
        req.body,
        req.adminContext?.user.username ?? "admin",
      );
      res.json({ ok: true, message });
    } catch (err) {
      next(err);
    }
  });

  router.delete("/:id", async (req, res, next) => {
    try {
      await deleteAdminMessage(
        env,
        String(req.params.id),
        req.adminContext?.user.username ?? "admin",
      );
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  return router;
}

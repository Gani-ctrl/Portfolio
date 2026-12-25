import { Router } from "express";
import type { BackendEnv } from "../../config/env.js";
import { createAdminAuthMiddleware } from "../../middleware/adminAuth.js";
import { createRateLimiter } from "../../middleware/rateLimiter.js";
import {
  listContactMessagesAdmin,
  submitContactMessage,
  type NotificationSenders,
} from "./contact.service.js";

export function createContactRouter(
  env: BackendEnv,
  senders?: NotificationSenders,
): Router {
  const router = Router();
  const requireAdmin = createAdminAuthMiddleware(env);
  const contactRateLimiter = createRateLimiter({
    windowMs: 60_000,
    maxRequests: 5,
  });

  // Public contact message submission (rate-limited + Zod-validated + dual notifications)
  router.post("/", contactRateLimiter, async (req, res, next) => {
    try {
      const clientIp =
        (req.headers["x-forwarded-for"]?.toString().split(",")[0] ?? req.ip ?? "unknown").trim();
      const headerIdempotencyKey =
        typeof req.headers["idempotency-key"] === "string"
          ? req.headers["idempotency-key"]
          : undefined;

      const result = await submitContactMessage(
        env,
        req.body,
        {
          clientIp,
          userAgent: req.headers["user-agent"],
          headerIdempotencyKey,
        },
        senders,
      );
      res.status(result.idempotentReplay ? 200 : 201).json(result);
    } catch (err) {
      next(err);
    }
  });

  // Admin-only inbox read: public users can never inspect submissions
  router.get("/", requireAdmin, async (_req, res, next) => {
    try {
      const result = await listContactMessagesAdmin(env);
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  return router;
}

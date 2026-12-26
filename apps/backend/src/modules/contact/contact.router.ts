import { Router } from "express";
import multer from "multer";
import type { BackendEnv } from "../../config/env.js";
import { createAdminAuthMiddleware } from "../../middleware/adminAuth.js";
import { HttpError } from "../../middleware/errorHandler.js";
import { createRateLimiter } from "../../middleware/rateLimiter.js";
import {
  listContactMessagesAdmin,
  submitContactMessage,
  type ContactEmailSender,
} from "./contact.service.js";

const contactAttachmentMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024,
    files: 3,
  },
});

export function createContactRouter(
  env: BackendEnv,
  emailSender?: ContactEmailSender,
): Router {
  const router = Router();
  const requireAdmin = createAdminAuthMiddleware(env);
  const contactRateLimiter = createRateLimiter({
    windowMs: 60_000,
    maxRequests: 5,
  });

  // Public contact submission (supports JSON or multipart/form-data with optional validated attachments)
  router.post(
    "/",
    contactRateLimiter,
    (req, res, next) => {
      const contentType = req.headers["content-type"] ?? "";
      if (!contentType.toLowerCase().startsWith("multipart/form-data")) {
        next();
        return;
      }

      contactAttachmentMiddleware.array("attachments", 3)(
        req,
        res,
        (err: unknown) => {
          if (err instanceof multer.MulterError) {
            if (err.code === "LIMIT_FILE_SIZE") {
              next(new HttpError(400, "Attached file exceeds the 10 MB limit."));
              return;
            }
            if (err.code === "LIMIT_FILE_COUNT" || err.code === "LIMIT_UNEXPECTED_FILE") {
              next(new HttpError(400, "You can attach up to 3 files per message."));
              return;
            }
            next(new HttpError(400, err.message));
            return;
          }
          if (err) {
            next(err);
            return;
          }
          next();
        },
      );
    },
    async (req, res, next) => {
      try {
        const clientIp = (
          req.headers["x-forwarded-for"]?.toString().split(",")[0] ??
          req.ip ??
          "unknown"
        ).trim();
        const headerIdempotencyKey =
          typeof req.headers["idempotency-key"] === "string"
            ? req.headers["idempotency-key"]
            : undefined;
        const uploadedFiles = Array.isArray(req.files)
          ? (req.files as Express.Multer.File[])
          : [];

        const result = await submitContactMessage(
          env,
          req.body,
          {
            clientIp,
            userAgent: req.headers["user-agent"],
            headerIdempotencyKey,
            files: uploadedFiles.map((f) => ({
              originalname: f.originalname,
              mimetype: f.mimetype,
              size: f.size,
              buffer: f.buffer,
            })),
          },
          emailSender,
        );
        res.status(result.idempotentReplay ? 200 : 201).json(result);
      } catch (err) {
        next(err);
      }
    },
  );

  // Admin-only inbox read: public visitors can never inspect contact submissions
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

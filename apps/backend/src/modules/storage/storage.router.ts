import { Router } from "express";
import multer from "multer";
import type { BackendEnv } from "../../config/env.js";
import { canUseDevLocalFallback } from "../../database/supabaseAdmin.js";
import { createAdminAuthMiddleware } from "../../middleware/adminAuth.js";
import { HttpError } from "../../middleware/errorHandler.js";
import {
  createSignedPortfolioUploadUrl,
  readDevStoredObject,
  resolvePrivateAssetSignedUrl,
  uploadValidatedAdminAsset,
} from "./storage.service.js";

const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024,
    files: 1,
  },
});

export function createStorageRouter(env: BackendEnv): Router {
  const router = Router();
  const requireAdmin = createAdminAuthMiddleware(env);

  router.post("/signed-upload", requireAdmin, async (req, res, next) => {
    try {
      const signed = await createSignedPortfolioUploadUrl(env, req.body);
      res.status(201).json({ ok: true, ...signed });
    } catch (err) {
      next(err);
    }
  });

  // Server-side magic-byte validated binary upload
  router.post(
    "/upload",
    requireAdmin,
    (req, res, next) => {
      uploadMiddleware.single("file")(req, res, (err: unknown) => {
        if (err instanceof multer.MulterError) {
          if (err.code === "LIMIT_FILE_SIZE") {
            next(new HttpError(400, "Uploaded file exceeds 10 MiB limit."));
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
      });
    },
    async (req, res, next) => {
      try {
        if (!req.file) {
          throw new HttpError(400, "No file uploaded in form field 'file'.");
        }
        const result = await uploadValidatedAdminAsset(env, {
          bucketRaw: req.body?.bucket,
          visibility: req.body?.visibility,
          fileBuffer: req.file.buffer,
          originalFileName: req.file.originalname,
          actorUsername: req.adminContext?.user.username ?? "admin",
        });
        res.status(201).json(result);
      } catch (err) {
        next(err);
      }
    },
  );

  // Admin-only signed URL lookup for private certificate originals & admin-uploads
  router.get("/signed-url", requireAdmin, async (req, res, next) => {
    try {
      const bucket = typeof req.query.bucket === "string" ? req.query.bucket : "";
      const objectPath = typeof req.query.path === "string" ? req.query.path : "";
      const signedUrl = await resolvePrivateAssetSignedUrl(env, bucket, objectPath);
      res.json({ ok: true, signedUrl });
    } catch (err) {
      next(err);
    }
  });

  // Public dev object reader (strictly serves 'public/' prefix only when dev fallback is explicitly enabled)
  router.get("/dev-object/:bucket/*", (req, res) => {
    if (!canUseDevLocalFallback(env)) {
      res.status(404).json({ ok: false, error: "Local dev storage is disabled." });
      return;
    }
    const objectPath = decodeURIComponent(
      req.path.replace(/^\/dev-object\/[^/]+\//, ""),
    );
    if (!objectPath.startsWith("public/")) {
      res.status(403).json({ ok: false, error: "Private objects cannot be accessed publicly." });
      return;
    }
    const found = readDevStoredObject(env, String(req.params.bucket), objectPath);
    if (!found) {
      res.status(404).json({ ok: false, error: "Asset not found." });
      return;
    }
    res.setHeader("Content-Type", found.mimeType);
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.send(found.buffer);
  });

  // Admin-only dev object reader (for 'private/' prefix certificates & admin-uploads)
  router.get("/admin-object/:bucket/*", requireAdmin, (req, res) => {
    const objectPath = decodeURIComponent(
      req.path.replace(/^\/admin-object\/[^/]+\//, ""),
    );
    const found = readDevStoredObject(env, String(req.params.bucket), objectPath);
    if (!found) {
      res.status(404).json({ ok: false, error: "Asset not found." });
      return;
    }
    res.setHeader("Content-Type", found.mimeType);
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "private, no-store");
    res.send(found.buffer);
  });

  return router;
}

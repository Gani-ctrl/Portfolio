import crypto from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import type { ApiErrorResponse } from "@portfolio/shared-types";
import type { BackendEnv } from "../config/env.js";

/**
 * Protects administrative endpoints (contact inbox management, signed asset uploads).
 * Denies access fail-closed whenever PORTFOLIO_ADMIN_API_KEY is unset or mismatched.
 */
export function createAdminAuthMiddleware(env: BackendEnv) {
  return function requireAdminApiKey(
    req: Request,
    res: Response<ApiErrorResponse>,
    next: NextFunction,
  ): void {
    const provided = req.headers["x-admin-api-key"];
    if (!env.adminApiKey || typeof provided !== "string" || !provided.trim()) {
      res.status(401).json({
        ok: false,
        error: "Unauthorized: valid administrator credentials required.",
      });
      return;
    }

    const expectedBuf = Buffer.from(env.adminApiKey, "utf8");
    const providedBuf = Buffer.from(provided.trim(), "utf8");

    if (
      expectedBuf.length !== providedBuf.length ||
      !crypto.timingSafeEqual(expectedBuf, providedBuf)
    ) {
      res.status(401).json({
        ok: false,
        error: "Unauthorized: valid administrator credentials required.",
      });
      return;
    }

    next();
  };
}

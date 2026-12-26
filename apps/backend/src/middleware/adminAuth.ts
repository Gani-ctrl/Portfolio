import crypto from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import type { AdminUserDto, ApiErrorResponse } from "@portfolio/shared-types";
import type { BackendEnv } from "../config/env.js";
import {
  ADMIN_CSRF_COOKIE,
  ADMIN_SESSION_COOKIE,
  verifyAdminSessionToken,
  verifyCsrfMatchesHash,
} from "../modules/auth/auth.service.js";
import { parseCookies } from "../utils/cookies.js";

export interface AuthenticatedAdminContext {
  via: "session" | "api-key";
  sessionId?: string;
  user: AdminUserDto;
}

declare module "express-serve-static-core" {
  interface Request {
    adminContext?: AuthenticatedAdminContext;
  }
}

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

function verifyAdminApiKeyHeader(
  env: BackendEnv,
  provided: string | string[] | undefined,
): boolean {
  if (!env.adminApiKey || typeof provided !== "string" || !provided.trim()) {
    return false;
  }
  const expectedBuf = Buffer.from(env.adminApiKey, "utf8");
  const providedBuf = Buffer.from(provided.trim(), "utf8");
  if (expectedBuf.length !== providedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}

/**
 * Protects private administrative endpoints via:
 *  1) Verified HttpOnly `gd_admin_session` cookie + X-CSRF-Token on mutations, OR
 *  2) Server-side `x-admin-api-key` matching `PORTFOLIO_ADMIN_API_KEY`.
 */
export function createAdminAuthMiddleware(env: BackendEnv) {
  return async function requireAdminAuth(
    req: Request,
    res: Response<ApiErrorResponse>,
    next: NextFunction,
  ): Promise<void> {
    const headerApiKey = req.headers["x-admin-api-key"];
    if (headerApiKey !== undefined) {
      if (!verifyAdminApiKeyHeader(env, headerApiKey)) {
        res.status(401).json({
          ok: false,
          error: "Unauthorized: invalid admin API key.",
        });
        return;
      }
      req.adminContext = {
        via: "api-key",
        user: {
          id: "api-key-admin",
          username: env.adminUsername ?? "admin-api-key",
          displayName: env.adminDisplayName,
          role: "super_admin",
          lastLoginAt: null,
        },
      };
      next();
      return;
    }

    const cookies = parseCookies(req.headers.cookie);
    const rawSessionToken = cookies[ADMIN_SESSION_COOKIE];
    const verifiedSession = await verifyAdminSessionToken(env, rawSessionToken);

    if (!verifiedSession) {
      res.status(401).json({
        ok: false,
        error: "Unauthorized: valid administrator session required.",
      });
      return;
    }

    if (MUTATING_METHODS.has(req.method.toUpperCase())) {
      const origin = req.headers.origin;
      if (origin && !env.corsOrigins.includes(origin)) {
        res.status(403).json({
          ok: false,
          error: "CSRF check failed: disallowed request origin.",
        });
        return;
      }

      const headerCsrf = req.headers["x-csrf-token"];
      const cookieCsrf = cookies[ADMIN_CSRF_COOKIE];
      if (
        typeof headerCsrf !== "string" ||
        !verifyCsrfMatchesHash(verifiedSession.csrfTokenHash, headerCsrf) ||
        (cookieCsrf && cookieCsrf !== headerCsrf.trim())
      ) {
        res.status(403).json({
          ok: false,
          error: "Invalid or missing CSRF security token.",
        });
        return;
      }
    }

    req.adminContext = {
      via: "session",
      sessionId: verifiedSession.sessionId,
      user: verifiedSession.user,
    };
    next();
  };
}

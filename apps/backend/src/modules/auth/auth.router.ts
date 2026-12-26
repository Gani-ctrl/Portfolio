import { Router, type Request } from "express";
import type { BackendEnv } from "../../config/env.js";
import { createRateLimiter } from "../../middleware/rateLimiter.js";
import { parseCookies, serializeCookie } from "../../utils/cookies.js";
import {
  ADMIN_CSRF_COOKIE,
  ADMIN_SESSION_COOKIE,
  buildSessionResponse,
  loginAdmin,
  logoutAdminSession,
} from "./auth.service.js";

function isSecureCookieRequest(req: Request, env: BackendEnv): boolean {
  const forwardedProto = req.headers["x-forwarded-proto"];
  return (
    env.nodeEnv === "production" ||
    req.secure ||
    (typeof forwardedProto === "string" && forwardedProto.includes("https"))
  );
}

export function createAuthRouter(env: BackendEnv): Router {
  const router = Router();

  // Strict rate limit for admin sign-in (5 attempts / 15 min per client IP)
  const loginRateLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    maxRequests: 5,
  });

  router.post("/login", loginRateLimiter, async (req, res, next) => {
    try {
      const clientIp =
        (
          req.headers["x-forwarded-for"]?.toString().split(",")[0] ??
          req.ip ??
          "unknown"
        ).trim();

      const result = await loginAdmin(env, req.body, {
        clientIp,
        userAgent: req.headers["user-agent"],
      });

      const secure = isSecureCookieRequest(req, env);
      const sameSite: "None" | "Lax" = secure ? "None" : "Lax";

      res.setHeader("Set-Cookie", [
        serializeCookie(ADMIN_SESSION_COOKIE, result.rawSessionToken, {
          httpOnly: true,
          secure,
          sameSite,
          path: "/",
          maxAgeSeconds: result.maxAgeSeconds,
        }),
        serializeCookie(ADMIN_CSRF_COOKIE, result.rawCsrfToken, {
          httpOnly: false,
          secure,
          sameSite,
          path: "/",
          maxAgeSeconds: result.maxAgeSeconds,
        }),
      ]);

      res.json({
        ok: true,
        authenticated: true,
        user: result.user,
        csrfToken: result.rawCsrfToken,
        expiresAt: result.expiresAt,
      });
    } catch (err) {
      next(err);
    }
  });

  router.get("/session", async (req, res, next) => {
    try {
      const origin = req.headers.origin;
      if (origin && !env.corsOrigins.includes(origin)) {
        res.status(403).json({
          authenticated: false,
          user: null,
          csrfToken: null,
          expiresAt: null,
        });
        return;
      }
      const cookies = parseCookies(req.headers.cookie);
      const session = await buildSessionResponse(
        env,
        cookies[ADMIN_SESSION_COOKIE],
      );
      if (session.authenticated && session.csrfToken) {
        const secure = isSecureCookieRequest(req, env);
        const sameSite: "None" | "Lax" = secure ? "None" : "Lax";
        res.setHeader(
          "Set-Cookie",
          serializeCookie(ADMIN_CSRF_COOKIE, session.csrfToken, {
            httpOnly: false,
            secure,
            sameSite,
            path: "/",
          }),
        );
      }
      res.setHeader("Cache-Control", "no-store");
      res.json(session);
    } catch (err) {
      next(err);
    }
  });

  router.post("/logout", async (req, res, next) => {
    try {
      const cookies = parseCookies(req.headers.cookie);
      await logoutAdminSession(env, cookies[ADMIN_SESSION_COOKIE]);

      const secure = isSecureCookieRequest(req, env);
      const sameSite: "None" | "Lax" = secure ? "None" : "Lax";

      res.setHeader("Set-Cookie", [
        serializeCookie(ADMIN_SESSION_COOKIE, "", {
          httpOnly: true,
          secure,
          sameSite,
          path: "/",
          maxAgeSeconds: 0,
        }),
        serializeCookie(ADMIN_CSRF_COOKIE, "", {
          httpOnly: false,
          secure,
          sameSite,
          path: "/",
          maxAgeSeconds: 0,
        }),
      ]);

      res.json({ ok: true, authenticated: false });
    } catch (err) {
      next(err);
    }
  });

  return router;
}

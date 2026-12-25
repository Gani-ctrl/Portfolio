import type { NextFunction, Request, Response } from "express";
import type { ApiErrorResponse } from "@portfolio/shared-types";

interface RateLimitEntry {
  timestamps: number[];
}

export interface SlidingWindowRateLimiterOptions {
  windowMs: number;
  maxRequests: number;
}

export function createRateLimiter(options: SlidingWindowRateLimiterOptions) {
  const buckets = new Map<string, RateLimitEntry>();

  return function rateLimitMiddleware(
    req: Request,
    res: Response<ApiErrorResponse>,
    next: NextFunction,
  ): void {
    const now = Date.now();
    const clientKey =
      (req.headers["x-forwarded-for"]?.toString().split(",")[0] ?? req.ip ?? "unknown").trim();

    const current = buckets.get(clientKey) ?? { timestamps: [] };
    current.timestamps = current.timestamps.filter((ts) => now - ts < options.windowMs);

    if (current.timestamps.length >= options.maxRequests) {
      const oldest = current.timestamps[0] ?? now;
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((options.windowMs - (now - oldest)) / 1000),
      );
      res.setHeader("Retry-After", String(retryAfterSeconds));
      res.status(429).json({
        ok: false,
        error: "Too many submissions from this address. Please wait a moment before trying again.",
      });
      return;
    }

    current.timestamps.push(now);
    buckets.set(clientKey, current);

    if (buckets.size > 1000) {
      for (const [key, entry] of buckets.entries()) {
        if (entry.timestamps.every((ts) => now - ts >= options.windowMs)) {
          buckets.delete(key);
        }
      }
    }

    next();
  };
}

import fs from "node:fs";
import path from "node:path";
import { parseEnv } from "node:util";
import { createApp } from "./app.js";
import { ensureInitialAdminFromEnv } from "./modules/auth/auth.service.js";
import {
  getAdminApiKeyDiagnostics,
  loadBackendEnv,
  validateBackendStartupEnv,
} from "./config/env.js";

// Load local gitignored .env files (and optional Render Secret File) safely without overwriting non-empty process.env values
function loadLocalEnvFiles() {
  const candidates = [
    path.resolve(process.cwd(), ".env"),
    path.resolve(process.cwd(), "../../.env"),
    ...(process.env.RENDER ? ["/etc/secrets/.env"] : []),
  ];
  for (const envPath of candidates) {
    if (!fs.existsSync(envPath)) continue;
    try {
      const parsed = parseEnv(fs.readFileSync(envPath, "utf8"));
      for (const [key, val] of Object.entries(parsed)) {
        const existing = process.env[key];
        const hasNonEmptyExisting =
          typeof existing === "string" && existing.trim().length > 0;
        if (!hasNonEmptyExisting && typeof val === "string" && val.trim().length > 0) {
          process.env[key] = val;
        }
      }
    } catch {
      // Ignore malformed optional local .env entries at startup
    }
  }
}

loadLocalEnvFiles();

const env = loadBackendEnv();
const adminKeyDiag = getAdminApiKeyDiagnostics(env);
console.log(
  `[portfolio-backend/config] Startup env check | production=${adminKeyDiag.productionMode} | PORTFOLIO_ADMIN_API_KEY_exists=${adminKeyDiag.exists} | PORTFOLIO_ADMIN_API_KEY_nonEmpty=${adminKeyDiag.nonEmpty}`,
);
const envCheck = validateBackendStartupEnv(env);
if (!envCheck.valid) {
  for (const errMsg of envCheck.errors) {
    console.error(`[portfolio-backend/config] ERROR: ${errMsg}`);
  }
  process.exit(1);
}
for (const warnMsg of envCheck.warnings) {
  console.warn(`[portfolio-backend/config] WARN: ${warnMsg}`);
}

await Promise.race([
  ensureInitialAdminFromEnv(env).catch((err: unknown) => {
    console.warn(
      `[portfolio-backend/auth] Startup admin sync skipped: ${err instanceof Error ? err.message : "unknown"}`,
    );
  }),
  new Promise<void>((resolve) => {
    const timer = setTimeout(() => {
      console.warn(
        "[portfolio-backend/auth] Startup admin sync timed out; continuing server startup.",
      );
      resolve();
    }, 3500);
    timer.unref();
  }),
]);

const app = createApp(env);

const server = app.listen(env.port, env.host, () => {
  console.log(
    `[portfolio-backend] Server started | Environment: ${env.nodeEnv} | Host: ${env.host} | PORT: ${env.port} | fallback=${env.allowDevLocalFallback} | corsOrigins=${env.corsOrigins.length}`,
  );
});

server.on("error", (err: NodeJS.ErrnoException) => {
  if (err.code === "EADDRINUSE") {
    console.error(
      `[portfolio-backend] ERROR: Port ${env.port} is already in use on ${env.host}.`,
    );
  } else if (err.code === "EACCES") {
    console.error(
      `[portfolio-backend] ERROR: Permission denied binding ${env.host}:${env.port} (${err.message}).`,
    );
  } else {
    console.error("[portfolio-backend] Server listen error:", err);
  }
  process.exit(1);
});

function shutdown(signal: string) {
  console.log(`[portfolio-backend] received ${signal}, shutting down cleanly...`);
  server.close(() => {
    process.exit(0);
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

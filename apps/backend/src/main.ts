import fs from "node:fs";
import path from "node:path";
import { createApp } from "./app.js";
import { ensureInitialAdminFromEnv } from "./modules/auth/auth.service.js";
import {
  loadBackendEnv,
  validateBackendStartupEnv,
} from "./config/env.js";

// Load local gitignored .env files safely if present (works when run via npm workspace too)
function loadLocalEnvFiles() {
  const candidates = [
    path.resolve(process.cwd(), ".env"),
    path.resolve(process.cwd(), "../../.env"),
  ];
  for (const envPath of candidates) {
    if (fs.existsSync(envPath) && typeof process.loadEnvFile === "function") {
      try {
        process.loadEnvFile(envPath);
      } catch {
        // Ignore malformed optional local .env entries at startup
      }
    }
  }
}

loadLocalEnvFiles();

const env = loadBackendEnv();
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

await ensureInitialAdminFromEnv(env);

const app = createApp(env);

const server = app.listen(env.port, env.host, () => {
  console.log(
    `[portfolio-backend] listening on http://${env.host === "0.0.0.0" ? "127.0.0.1" : env.host}:${env.port} (${env.nodeEnv}) | origins=${env.corsOrigins.length}`,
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

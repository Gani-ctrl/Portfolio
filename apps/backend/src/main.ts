import fs from "node:fs";
import path from "node:path";
import { createApp } from "./app.js";
import { loadBackendEnv } from "./config/env.js";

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
const app = createApp(env);

const server = app.listen(env.port, () => {
  console.log(
    `[portfolio-backend] listening on http://127.0.0.1:${env.port} (${env.nodeEnv})`,
  );
});

function shutdown(signal: string) {
  console.log(`[portfolio-backend] received ${signal}, shutting down cleanly...`);
  server.close(() => {
    process.exit(0);
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

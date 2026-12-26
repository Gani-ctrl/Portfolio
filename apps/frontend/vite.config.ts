import fs from "node:fs";
import path from "node:path";
import { parseEnv } from "node:util";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const devApiProxy = {
  "/api": {
    target: "http://127.0.0.1:4000",
    changeOrigin: true,
  },
};

export default defineConfig(({ command }) => {
  const rootEnvDir = path.resolve(__dirname, "../..");
  // Root `.env` carries backend variables including `NODE_ENV=development`.
  // Keeping `envDir` scoped to `apps/frontend` on `build` prevents Vite's loader
  // from reading backend `NODE_ENV=development` and emitting a dev JSX bundle with
  // `import.meta.env.PROD === false`, while still forwarding root `VITE_*` keys.
  if (command === "build") {
    process.env.NODE_ENV = "production";
    delete process.env.VITE_USER_NODE_ENV;
    const rootEnvFile = path.join(rootEnvDir, ".env");
    if (fs.existsSync(rootEnvFile)) {
      try {
        const parsed = parseEnv(fs.readFileSync(rootEnvFile, "utf8"));
        for (const [key, value] of Object.entries(parsed)) {
          if (key.startsWith("VITE_") && !process.env[key] && value) {
            process.env[key] = value;
          }
        }
      } catch {
        // Ignore optional malformed root .env when Vercel/OS env vars are used
      }
    }
  }

  return {
    envDir: command === "build" ? __dirname : rootEnvDir,
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
    server: {
      host: true,
      port: 5173,
      proxy: devApiProxy,
    },
    preview: {
      proxy: devApiProxy,
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            const normalized = id.replace(/\\/g, "/");
            if (
              normalized.includes("/node_modules/react/") ||
              normalized.includes("/node_modules/react-dom/") ||
              normalized.includes("/node_modules/scheduler/")
            ) {
              return "react-vendor";
            }
            if (
              normalized.includes("/node_modules/motion/") ||
              normalized.includes("/node_modules/framer-motion/") ||
              normalized.includes("/node_modules/motion-dom/") ||
              normalized.includes("/node_modules/motion-utils/")
            ) {
              return "motion-vendor";
            }
            if (normalized.includes("/node_modules/lucide-react/")) {
              return "ui-vendor";
            }
            if (
              normalized.includes("/node_modules/zod/") ||
              normalized.includes("/packages/validation/")
            ) {
              return "validation-vendor";
            }
          },
        },
      },
    },
  };
});

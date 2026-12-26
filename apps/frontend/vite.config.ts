import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const devApiProxy = {
  "/api": {
    target: "http://127.0.0.1:4000",
    changeOrigin: true,
  },
};

export default defineConfig({
  envDir: path.resolve(__dirname, "../.."),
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
});

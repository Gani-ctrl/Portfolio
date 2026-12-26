import { spawn } from "node:child_process";
import path from "node:path";

const rootDir = process.cwd();
const frontendDir = path.resolve(rootDir, "apps/frontend");
const viteBin = path.resolve(rootDir, "node_modules/vite/bin/vite.js");

const children = [
  spawn(process.execPath, ["--import", "tsx", "apps/backend/src/main.ts"], {
    cwd: rootDir,
    stdio: "inherit",
    env: process.env,
  }),
  spawn(process.execPath, [viteBin], {
    cwd: frontendDir,
    stdio: "inherit",
    env: process.env,
  }),
];

function shutdown(signal) {
  for (const child of children) {
    if (!child.killed) {
      child.kill(signal);
    }
  }
  process.exit(0);
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

for (const child of children) {
  child.on("exit", (code) => {
    if (code && code !== 0) {
      for (const other of children) {
        if (!other.killed) other.kill("SIGTERM");
      }
      process.exit(code);
    }
  });
}

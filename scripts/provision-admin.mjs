#!/usr/bin/env node
/**
 * Secure Administrator Provisioning Script
 *
 * Hashes the administrator password with Argon2id (never stores plaintext) and:
 *  - Upserts into Supabase `public.admin_users` when SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY exist, OR
 *  - Outputs the SQL statement + hashed `.env` variables for offline provisioning.
 *
 * Usage:
 *   npm run admin:provision
 *   npm run admin:provision -- --username ganesh --display-name "Dasari Tirumala Ganesh"
 */
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import readline from "node:readline";

const require = createRequire(import.meta.url);
const rootDir = process.cwd();

function loadOptionalEnv() {
  const candidates = [
    path.resolve(rootDir, ".env"),
    path.resolve(rootDir, "apps/backend/.env"),
  ];
  for (const envPath of candidates) {
    if (fs.existsSync(envPath) && typeof process.loadEnvFile === "function") {
      try {
        process.loadEnvFile(envPath);
      } catch {
        // Ignore malformed optional local .env entries
      }
    }
  }
}

function loadModuleFromWorkspace(pkgName) {
  const candidates = [
    path.resolve(rootDir, "node_modules", pkgName),
    path.resolve(rootDir, "apps/backend/node_modules", pkgName),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return require(candidate);
    }
  }
  return require(pkgName);
}

function parseArg(flag) {
  const idx = process.argv.indexOf(flag);
  if (idx >= 0 && idx + 1 < process.argv.length) {
    return process.argv[idx + 1];
  }
  return undefined;
}

function askQuestion(promptText) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  return new Promise((resolve) => {
    rl.question(promptText, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

function askHiddenPassword(promptText) {
  if (!process.stdin.isTTY) {
    return askQuestion(promptText);
  }
  return new Promise((resolve) => {
    process.stdout.write(promptText);
    const stdin = process.stdin;
    const onData = (buf) => {
      const char = buf.toString("utf8");
      if (char === "\n" || char === "\r" || char === "\u0004") {
        stdin.setRawMode(false);
        stdin.pause();
        stdin.removeListener("data", onData);
        process.stdout.write("\n");
        resolve(password);
      } else if (char === "\u0003") {
        process.exit(1);
      } else if (char === "\b" || char === "\x7f") {
        if (password.length > 0) {
          password = password.slice(0, -1);
          process.stdout.write("\b \b");
        }
      } else {
        password += char;
        process.stdout.write("*");
      }
    };
    let password = "";
    stdin.setRawMode(true);
    stdin.resume();
    stdin.on("data", onData);
  });
}

async function main() {
  loadOptionalEnv();
  const argon2 = loadModuleFromWorkspace("argon2");
  const isSeedMode =
    process.argv.includes("--seed") || process.argv.includes("--from-env");

  let username =
    parseArg("--username") ??
    process.env.PROVISION_ADMIN_USERNAME ??
    process.env.ADMIN_USERNAME ??
    "";
  let displayName =
    parseArg("--display-name") ??
    process.env.PROVISION_ADMIN_DISPLAY_NAME ??
    process.env.ADMIN_DISPLAY_NAME ??
    "Dasari Tirumala Ganesh";
  let password =
    parseArg("--password") ??
    process.env.PROVISION_ADMIN_PASSWORD ??
    process.env.ADMIN_PASSWORD ??
    "";
  const envHash =
    process.env.ADMIN_PASSWORD_HASH &&
    process.env.ADMIN_PASSWORD_HASH.trim().startsWith("$argon2")
      ? process.env.ADMIN_PASSWORD_HASH.trim()
      : "";

  if (!username) {
    if (isSeedMode) {
      console.error(
        "Error: Set ADMIN_USERNAME (e.g. Ganesh@1038) in .env before running --seed.",
      );
      process.exit(1);
    }
    username = await askQuestion("Admin Username (3-64 chars, a-zA-Z0-9.@_-): ");
  }
  username = username.trim();
  if (!/^[a-zA-Z0-9.@_-]{3,64}$/.test(username)) {
    console.error(
      "Error: Username must be 3-64 characters using letters, numbers, '.', '@', '_', or '-'.",
    );
    process.exit(1);
  }

  if (
    !isSeedMode &&
    !parseArg("--display-name") &&
    !process.env.PROVISION_ADMIN_DISPLAY_NAME
  ) {
    const enteredDisplay = await askQuestion(
      `Display Name [${displayName}]: `,
    );
    if (enteredDisplay) displayName = enteredDisplay;
  }

  if (!password && !envHash) {
    if (isSeedMode) {
      console.error(
        "Error: Set ADMIN_PASSWORD (8-128 chars) or ADMIN_PASSWORD_HASH in backend .env before running `npm run admin:seed`.",
      );
      process.exit(1);
    }
    password = await askHiddenPassword("Admin Password (min 8 chars): ");
    const confirm = await askHiddenPassword("Confirm Password: ");
    if (password !== confirm) {
      console.error("Error: Passwords do not match.");
      process.exit(1);
    }
  }

  let passwordHash = envHash;
  if (password) {
    if (password.length < 8 || password.length > 128) {
      console.error("Error: Password must be between 8 and 128 characters.");
      process.exit(1);
    }
    passwordHash = await argon2.hash(password, {
      type: argon2.argon2id,
      memoryCost: 65536,
      timeCost: 3,
      parallelism: 1,
    });
  }

  const supabaseUrl = process.env.SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const hasRealServiceKey =
    Boolean(supabaseUrl && serviceKey) &&
    !serviceKey.startsWith("your_") &&
    !serviceKey.includes("replace-with-");

  if (hasRealServiceKey) {
    const { createClient } = loadModuleFromWorkspace("@supabase/supabase-js");
    const supabase = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const escapedLower = username.toLowerCase().replace(/[%_\\]/g, "\\$&");
    const { data: existing, error: fetchErr } = await supabase
      .from("admin_users")
      .select("id,username")
      .ilike("username", escapedLower)
      .maybeSingle();

    if (fetchErr) {
      console.error(`Supabase lookup failed: ${fetchErr.message}`);
      process.exit(1);
    }

    const writeOp = existing
      ? supabase
          .from("admin_users")
          .update({
            username,
            display_name: displayName,
            password_hash: passwordHash,
            role: "super_admin",
            is_active: true,
          })
          .eq("id", existing.id)
      : supabase.from("admin_users").insert({
          username,
          display_name: displayName,
          password_hash: passwordHash,
          role: "super_admin",
          is_active: true,
        });

    const { error } = await writeOp;
    if (error) {
      console.error(`Supabase provisioning failed: ${error.message}`);
      process.exit(1);
    }

    console.log(
      `\n[ok] ${existing ? "Updated" : "Provisioned"} super_admin "${username}" in Supabase admin_users (Argon2id).\n`,
    );
    return;
  }

  console.log(
    "\n[info] SUPABASE_SERVICE_ROLE_KEY is not configured in .env yet (backend auto-syncs ADMIN_PASSWORD with Argon2id on startup for local auth).\n",
  );
  console.log(
    "Option 1 — Run this SQL inside Supabase SQL Editor (after applying migrations 0009 & 0010):\n",
  );
  console.log(
    `INSERT INTO public.admin_users (username, display_name, password_hash, role, is_active)
VALUES ('${username.replaceAll("'", "''")}', '${displayName.replaceAll("'", "''")}', '${passwordHash}', 'super_admin', true)
ON CONFLICT ((lower(username))) DO UPDATE SET
  username = EXCLUDED.username,
  display_name = EXCLUDED.display_name,
  password_hash = EXCLUDED.password_hash,
  is_active = true;`,
  );
  console.log(
    "\nOption 2 — Add this Argon2id hash to your local/backend .env (never commit .env!):\n",
  );
  console.log(`ADMIN_USERNAME=${username}`);
  console.log(`ADMIN_DISPLAY_NAME=${displayName}`);
  console.log(`ADMIN_PASSWORD_HASH='${passwordHash}'\n`);
}

main().catch((err) => {
  console.error("Provisioning error:", err);
  process.exit(1);
});

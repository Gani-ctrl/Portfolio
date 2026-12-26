export interface BackendEnv {
  nodeEnv: string;
  host: string;
  port: number;
  corsOrigins: string[];
  supabaseUrl: string | null;
  supabaseAnonKey: string | null;
  supabaseServiceRoleKey: string | null;
  allowDevLocalFallback: boolean;
  adminApiKey: string | null;
  adminUsername: string | null;
  adminPassword: string | null;
  adminPasswordHash: string | null;
  adminDisplayName: string;
  devDataFile: string | null;
  resendApiKey: string | null;
  emailFrom: string | null;
  contactEmail: string;
}

function normalizeUrl(raw: string | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (
    !trimmed ||
    trimmed.includes("YOUR_PROJECT_REF") ||
    trimmed.includes("your-project")
  ) {
    return null;
  }
  return trimmed;
}

function normalizeSecret(raw: string | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (
    !trimmed ||
    trimmed.startsWith("your_") ||
    trimmed.startsWith("your-") ||
    trimmed.includes("replace-with-")
  ) {
    return null;
  }
  return trimmed;
}

export function loadBackendEnv(): BackendEnv {
  const port = Number.parseInt(
    process.env.BACKEND_PORT ?? process.env.PORT ?? "4000",
    10,
  );
  const rawOrigins =
    process.env.CORS_ORIGINS ??
    process.env.CORS_ORIGIN ??
    "http://localhost:5173,http://127.0.0.1:5173,http://localhost:5174,http://127.0.0.1:5174,http://localhost:4173,http://127.0.0.1:4173";

  const nodeEnv = process.env.NODE_ENV ?? "development";
  const rawFallbackFlag =
    process.env.ALLOW_DEV_LOCAL_FALLBACK?.trim().toLowerCase() ?? "";
  const allowDevLocalFallback =
    nodeEnv !== "production" &&
    (rawFallbackFlag === "true" ||
      rawFallbackFlag === "1" ||
      rawFallbackFlag === "yes");

  return {
    nodeEnv,
    host:
      process.env.BACKEND_HOST?.trim() ||
      process.env.HOST?.trim() ||
      "0.0.0.0",
    port: Number.isFinite(port) && port > 0 ? port : 4000,
    corsOrigins: rawOrigins
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean),
    supabaseUrl: normalizeUrl(
      process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL,
    ),
    supabaseAnonKey: normalizeSecret(
      process.env.SUPABASE_ANON_KEY ?? process.env.VITE_SUPABASE_ANON_KEY,
    ),
    supabaseServiceRoleKey: normalizeSecret(process.env.SUPABASE_SERVICE_ROLE_KEY),
    allowDevLocalFallback,
    adminApiKey: normalizeSecret(
      process.env.PORTFOLIO_ADMIN_API_KEY ?? process.env.ADMIN_API_TOKEN,
    ),
    adminUsername: normalizeSecret(process.env.ADMIN_USERNAME),
    adminPassword: normalizeSecret(process.env.ADMIN_PASSWORD),
    adminPasswordHash:
      process.env.ADMIN_PASSWORD_HASH &&
      process.env.ADMIN_PASSWORD_HASH.trim().startsWith("$argon2")
        ? process.env.ADMIN_PASSWORD_HASH.trim()
        : null,
    adminDisplayName:
      process.env.ADMIN_DISPLAY_NAME?.trim() || "Dasari Tirumala Ganesh",
    devDataFile: process.env.PORTFOLIO_DEV_DATA_FILE?.trim() || null,
    resendApiKey: normalizeSecret(process.env.RESEND_API_KEY),
    emailFrom: normalizeSecret(process.env.EMAIL_FROM),
    contactEmail:
      normalizeSecret(process.env.CONTACT_EMAIL) ?? "tirumalaganeshd@gmail.com",
  };
}

export interface EnvValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export function validateBackendStartupEnv(env: BackendEnv): EnvValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const rawPort = process.env.BACKEND_PORT ?? process.env.PORT;
  if (rawPort !== undefined && rawPort.trim() !== "") {
    const parsedPort = Number.parseInt(rawPort, 10);
    if (!Number.isFinite(parsedPort) || parsedPort <= 0 || parsedPort > 65535) {
      errors.push(`Invalid PORT/BACKEND_PORT value "${rawPort}". Expected integer 1..65535.`);
    }
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(env.contactEmail)) {
    errors.push("CONTACT_EMAIL must be a valid email address.");
  }

  if (env.supabaseUrl) {
    try {
      const parsed = new URL(env.supabaseUrl);
      if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
        errors.push("SUPABASE_URL must use http:// or https://.");
      }
    } catch {
      errors.push("SUPABASE_URL is not a valid URL.");
    }
  } else {
    warnings.push(
      "SUPABASE_URL is not configured — public read endpoints will serve verified fallback catalog data.",
    );
  }

  if (
    env.nodeEnv === "production" &&
    process.env.ALLOW_DEV_LOCAL_FALLBACK?.trim().toLowerCase() === "true"
  ) {
    warnings.push(
      "ALLOW_DEV_LOCAL_FALLBACK is ignored in production — live Supabase persistence is strictly enforced.",
    );
  }

  if (!env.supabaseServiceRoleKey) {
    warnings.push(
      env.allowDevLocalFallback
        ? "SUPABASE_SERVICE_ROLE_KEY is missing — ALLOW_DEV_LOCAL_FALLBACK=true is active (dev JSON/local uploads only, NOT persisted to Supabase)."
        : "SUPABASE_SERVICE_ROLE_KEY is missing — Admin CMS writes and storage uploads will reject with HTTP 503 until service-role credentials are set.",
    );
  }

  if (!env.adminApiKey) {
    warnings.push(
      "PORTFOLIO_ADMIN_API_KEY is missing — admin inbox and storage signed-upload routes will reject requests with 503.",
    );
  }

  if (!env.adminUsername || (!env.adminPasswordHash && !env.adminPassword)) {
    warnings.push(
      "Admin CMS credentials are incomplete (set ADMIN_USERNAME and ADMIN_PASSWORD or ADMIN_PASSWORD_HASH in backend .env, or run `npm run admin:seed`).",
    );
  }

  if (!env.resendApiKey || !env.emailFrom) {
    warnings.push(
      "RESEND_API_KEY and/or EMAIL_FROM missing — POST /api/contact stores inquiries and returns HTTP 503 until Resend credentials are set.",
    );
  }

  if (env.nodeEnv === "production" && env.corsOrigins.length === 0) {
    warnings.push(
      "CORS_ORIGINS is empty in production — browser requests from external origins may be rejected.",
    );
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

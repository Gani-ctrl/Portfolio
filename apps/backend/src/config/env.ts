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

const KNOWN_PLACEHOLDER_SECRETS = new Set([
  "your_supabase_anon_key",
  "your_supabase_service_role_key",
  "your_resend_api_key",
  "replace-with-strong-random-admin-token",
  "your-secret-here",
]);

function isPlaceholderSecret(trimmed: string): boolean {
  return KNOWN_PLACEHOLDER_SECRETS.has(trimmed.toLowerCase());
}

function normalizeSecret(raw: string | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed || isPlaceholderSecret(trimmed)) {
    return null;
  }
  return trimmed;
}

export interface AdminApiKeyDiagnostics {
  exists: boolean;
  nonEmpty: boolean;
  productionMode: boolean;
  rejectedPlaceholder: boolean;
  whitespaceKeyDetected: boolean;
}

export function getAdminApiKeyDiagnostics(
  env: BackendEnv,
  rawEnv: NodeJS.ProcessEnv = process.env,
): AdminApiKeyDiagnostics {
  const hasPrimary = Object.prototype.hasOwnProperty.call(
    rawEnv,
    "PORTFOLIO_ADMIN_API_KEY",
  );
  const rawPrimary = rawEnv.PORTFOLIO_ADMIN_API_KEY;
  const primaryTrimmed = typeof rawPrimary === "string" ? rawPrimary.trim() : "";

  const whitespaceKeyDetected = Object.keys(rawEnv).some(
    (k) => k !== "PORTFOLIO_ADMIN_API_KEY" && k.trim() === "PORTFOLIO_ADMIN_API_KEY",
  );

  return {
    exists: hasPrimary,
    nonEmpty: primaryTrimmed.length > 0,
    productionMode: env.nodeEnv === "production",
    rejectedPlaceholder: primaryTrimmed.length > 0 && isPlaceholderSecret(primaryTrimmed),
    whitespaceKeyDetected,
  };
}

export function loadBackendEnv(): BackendEnv {
  const explicitNodeEnv = process.env.NODE_ENV?.trim();
  const isProdFlag = process.argv.includes("--production");
  const isCloudRuntime =
    process.env.RENDER === "true" ||
    Boolean(
      process.env.RENDER_SERVICE_ID ||
        process.env.RENDER_EXTERNAL_URL ||
        process.env.RAILWAY_ENVIRONMENT ||
        process.env.FLY_APP_NAME,
    );

  const nodeEnv =
    explicitNodeEnv && explicitNodeEnv !== "development"
      ? explicitNodeEnv
      : isProdFlag || isCloudRuntime
        ? "production"
        : explicitNodeEnv || "development";

  const rawPort = process.env.PORT?.trim() || process.env.BACKEND_PORT?.trim() || "";
  const port = rawPort
    ? Number.parseInt(rawPort, 10)
    : nodeEnv === "production"
      ? Number.NaN
      : 4000;

  const defaultDevOrigins =
    "http://localhost:5173,http://127.0.0.1:5173,http://localhost:5174,http://127.0.0.1:5174,http://localhost:4173,http://127.0.0.1:4173";
  const rawOrigins =
    process.env.CORS_ORIGINS ??
    process.env.CORS_ORIGIN ??
    (nodeEnv === "production" ? "" : defaultDevOrigins);

  const rawFallbackFlag =
    process.env.ALLOW_DEV_LOCAL_FALLBACK?.trim().toLowerCase() ?? "";
  const allowDevLocalFallback =
    nodeEnv !== "production" &&
    (rawFallbackFlag === "true" ||
      rawFallbackFlag === "1" ||
      rawFallbackFlag === "yes");

  const requestedHost =
    process.env.BACKEND_HOST?.trim() || process.env.HOST?.trim() || "";
  const host =
    nodeEnv === "production"
      ? requestedHost &&
        requestedHost !== "127.0.0.1" &&
        requestedHost !== "localhost"
        ? requestedHost
        : "0.0.0.0"
      : requestedHost || "0.0.0.0";

  return {
    nodeEnv,
    host,
    port,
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
    adminApiKey:
      normalizeSecret(process.env.PORTFOLIO_ADMIN_API_KEY) ??
      normalizeSecret(process.env.ADMIN_API_TOKEN),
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
  const isProd = env.nodeEnv === "production";

  const rawPort = process.env.PORT?.trim() || process.env.BACKEND_PORT?.trim();
  if (rawPort !== undefined && rawPort !== "") {
    const parsedPort = Number.parseInt(rawPort, 10);
    if (!Number.isFinite(parsedPort) || parsedPort <= 0 || parsedPort > 65535) {
      errors.push(`Invalid PORT/BACKEND_PORT value "${rawPort}". Expected integer 1..65535.`);
    }
  } else if (isProd && (!Number.isFinite(env.port) || env.port <= 0 || env.port > 65535)) {
    errors.push(
      "PORT environment variable is required in production (fallback port 4000 is reserved for local development).",
    );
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
  } else if (isProd) {
    errors.push("SUPABASE_URL is required in production.");
  } else {
    warnings.push(
      "SUPABASE_URL is not configured — public read endpoints will serve verified fallback catalog data.",
    );
  }

  if (isProd) {
    const requestedHost =
      process.env.BACKEND_HOST?.trim() || process.env.HOST?.trim();
    if (requestedHost === "127.0.0.1" || requestedHost === "localhost") {
      warnings.push(
        `Loopback host "${requestedHost}" is overridden to "0.0.0.0" in production so the service accepts external traffic.`,
      );
    }
  }

  if (
    isProd &&
    process.env.ALLOW_DEV_LOCAL_FALLBACK?.trim().toLowerCase() === "true"
  ) {
    warnings.push(
      "ALLOW_DEV_LOCAL_FALLBACK is ignored in production — live Supabase persistence is strictly enforced.",
    );
  }

  if (!env.supabaseServiceRoleKey) {
    const msg = env.allowDevLocalFallback
      ? "SUPABASE_SERVICE_ROLE_KEY is missing — ALLOW_DEV_LOCAL_FALLBACK=true is active (dev JSON/local uploads only, NOT persisted to Supabase)."
      : "SUPABASE_SERVICE_ROLE_KEY is missing — Admin CMS database & storage persistence require service-role credentials.";
    if (isProd) {
      errors.push(msg);
    } else {
      warnings.push(msg);
    }
  }

  if (!env.adminApiKey) {
    const diag = getAdminApiKeyDiagnostics(env);
    if (isProd) {
      if (diag.rejectedPlaceholder) {
        errors.push(
          "PORTFOLIO_ADMIN_API_KEY cannot use a template placeholder value in production.",
        );
      } else if (diag.whitespaceKeyDetected) {
        errors.push(
          "PORTFOLIO_ADMIN_API_KEY is required in production (detected extra whitespace around environment variable name).",
        );
      } else if (diag.exists && !diag.nonEmpty) {
        errors.push(
          "PORTFOLIO_ADMIN_API_KEY is set in environment but its value is EMPTY (common when imported from a blank `.env` entry). Enter a non-empty random secret in Render Dashboard -> Environment -> PORTFOLIO_ADMIN_API_KEY and redeploy.",
        );
      } else {
        errors.push(
          "PORTFOLIO_ADMIN_API_KEY is required in production for protected admin inbox and storage operations.",
        );
      }
    } else {
      warnings.push(
        "PORTFOLIO_ADMIN_API_KEY is missing — admin API-key header auth is disabled.",
      );
    }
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

  if (isProd && env.corsOrigins.length === 0) {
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

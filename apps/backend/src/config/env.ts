export interface BackendEnv {
  nodeEnv: string;
  port: number;
  corsOrigins: string[];
  supabaseUrl: string | null;
  supabaseAnonKey: string | null;
  supabaseServiceRoleKey: string | null;
  adminApiKey: string | null;
  resendApiKey: string | null;
  emailFrom: string | null;
  contactEmail: string;
  whatsappAccessToken: string | null;
  whatsappPhoneNumberId: string | null;
  whatsappRecipientNumber: string | null;
  whatsappTemplateName: string | null;
  whatsappTemplateLang: string;
  whatsappApiVersion: string;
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
    "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173";

  return {
    nodeEnv: process.env.NODE_ENV ?? "development",
    port: Number.isFinite(port) && port > 0 ? port : 4000,
    corsOrigins: rawOrigins
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean),
    supabaseUrl: normalizeUrl(process.env.SUPABASE_URL),
    supabaseAnonKey: normalizeSecret(process.env.SUPABASE_ANON_KEY),
    supabaseServiceRoleKey: normalizeSecret(process.env.SUPABASE_SERVICE_ROLE_KEY),
    adminApiKey: normalizeSecret(
      process.env.PORTFOLIO_ADMIN_API_KEY ?? process.env.ADMIN_API_TOKEN,
    ),
    resendApiKey: normalizeSecret(process.env.RESEND_API_KEY),
    emailFrom: normalizeSecret(process.env.EMAIL_FROM),
    contactEmail:
      normalizeSecret(process.env.CONTACT_EMAIL) ?? "tirumalaganeshd@gmail.com",
    whatsappAccessToken: normalizeSecret(process.env.WHATSAPP_ACCESS_TOKEN),
    whatsappPhoneNumberId: normalizeSecret(process.env.WHATSAPP_PHONE_NUMBER_ID),
    whatsappRecipientNumber: normalizeSecret(
      process.env.WHATSAPP_RECIPIENT_NUMBER,
    ),
    whatsappTemplateName: normalizeSecret(process.env.WHATSAPP_TEMPLATE_NAME),
    whatsappTemplateLang:
      normalizeSecret(process.env.WHATSAPP_TEMPLATE_LANG) ?? "en_US",
    whatsappApiVersion:
      normalizeSecret(process.env.WHATSAPP_API_VERSION) ?? "v22.0",
  };
}

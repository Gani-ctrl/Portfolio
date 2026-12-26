import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { BackendEnv } from "../config/env.js";
import { HttpError } from "../middleware/errorHandler.js";

let cachedAdminClient: SupabaseClient | null | undefined;
let cachedAdminSignature = "";

let cachedAnonClient: SupabaseClient | null | undefined;
let cachedAnonSignature = "";

/**
 * Returns a server-only Supabase admin client authenticated with the service_role key.
 * Returns null gracefully when SERVICE_ROLE_KEY is absent.
 */
export function getSupabaseAdminClient(env: BackendEnv): SupabaseClient | null {
  const signature = `${env.supabaseUrl ?? ""}:${env.supabaseServiceRoleKey ?? ""}`;
  if (cachedAdminClient !== undefined && cachedAdminSignature === signature) {
    return cachedAdminClient;
  }

  cachedAdminSignature = signature;
  if (!env.supabaseUrl || !env.supabaseServiceRoleKey) {
    cachedAdminClient = null;
    return null;
  }

  cachedAdminClient = createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });

  return cachedAdminClient;
}

/**
 * Returns a publishable/anon Supabase client for RLS-enforced fallback inserts
 * when SUPABASE_URL + SUPABASE_ANON_KEY are configured without SERVICE_ROLE_KEY.
 */
export function getSupabaseAnonClient(env: BackendEnv): SupabaseClient | null {
  const signature = `${env.supabaseUrl ?? ""}:${env.supabaseAnonKey ?? ""}`;
  if (cachedAnonClient !== undefined && cachedAnonSignature === signature) {
    return cachedAnonClient;
  }

  cachedAnonSignature = signature;
  if (!env.supabaseUrl || !env.supabaseAnonKey) {
    cachedAnonClient = null;
    return null;
  }

  cachedAnonClient = createClient(env.supabaseUrl, env.supabaseAnonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });

  return cachedAnonClient;
}

export function getSupabaseReadClient(
  env: BackendEnv,
): SupabaseClient | null {
  return getSupabaseAdminClient(env) ?? getSupabaseAnonClient(env);
}

export function canUseDevLocalFallback(env: BackendEnv): boolean {
  return env.nodeEnv !== "production" && env.allowDevLocalFallback === true;
}

export function requireSupabaseAdminClient(
  env: BackendEnv,
  operationLabel = "persist CMS data",
): SupabaseClient | null {
  const client = getSupabaseAdminClient(env);
  if (client) {
    return client;
  }
  if (canUseDevLocalFallback(env)) {
    return null;
  }
  throw new HttpError(
    503,
    `Database persistence unavailable to ${operationLabel}: Supabase service-role credentials are not configured and local JSON fallback is disabled.`,
  );
}

export function assertSupabaseWriteOk(
  error: { message?: string } | null | undefined,
  operationDesc: string,
): void {
  if (error) {
    throw new HttpError(
      502,
      `Supabase persistence failed (${operationDesc}): ${error.message ?? "unknown database error"}`,
    );
  }
}

export function resetSupabaseAdminCache(): void {
  cachedAdminClient = undefined;
  cachedAdminSignature = "";
  cachedAnonClient = undefined;
  cachedAnonSignature = "";
}

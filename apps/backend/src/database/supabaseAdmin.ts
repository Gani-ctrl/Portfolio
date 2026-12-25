import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { BackendEnv } from "../config/env.js";

let cachedAdminClient: SupabaseClient | null | undefined;
let cachedKeySignature = "";

/**
 * Returns a server-only Supabase admin client authenticated with the service_role key.
 * Returns null gracefully when Supabase environment variables are not configured so local
 * fallback verification works without exposing dummy credentials.
 */
export function getSupabaseAdminClient(env: BackendEnv): SupabaseClient | null {
  const signature = `${env.supabaseUrl ?? ""}:${env.supabaseServiceRoleKey ?? ""}`;
  if (cachedAdminClient !== undefined && cachedKeySignature === signature) {
    return cachedAdminClient;
  }

  cachedKeySignature = signature;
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

export function resetSupabaseAdminCache(): void {
  cachedAdminClient = undefined;
  cachedKeySignature = "";
}

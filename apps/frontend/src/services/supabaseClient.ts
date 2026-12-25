import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

function isConfigured(value: string | undefined): value is string {
  if (!value) return false;
  const trimmed = value.trim();
  return (
    trimmed.length > 0 &&
    !trimmed.includes("YOUR_PROJECT_REF") &&
    !trimmed.startsWith("your_")
  );
}

let browserClient: SupabaseClient | null = null;

/**
 * Browser-safe Supabase client initialized ONLY with public anon credentials.
 * Never place service_role keys in frontend code.
 */
export function getSupabaseBrowserClient(): SupabaseClient | null {
  if (!isConfigured(supabaseUrl) || !isConfigured(supabaseAnonKey)) {
    return null;
  }
  if (!browserClient) {
    browserClient = createClient(supabaseUrl, supabaseAnonKey);
  }
  return browserClient;
}

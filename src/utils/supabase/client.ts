import { createClient as createSupabaseJsClient, type SupabaseClient } from "@supabase/supabase-js";

export function getSupabaseBrowserEnv() {
  const env = (import.meta as any).env || {};
  const supabaseUrl = String(env.VITE_SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL || "").trim();
  const supabaseKey = String(
    env.VITE_SUPABASE_PUBLISHABLE_KEY ||
      env.VITE_SUPABASE_ANON_KEY ||
      env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      ""
  ).trim();
  const configured = Boolean(supabaseUrl && supabaseKey && supabaseUrl.startsWith("http"));
  return {
    supabaseUrl,
    supabaseKey,
    configured,
  };
}

let cachedClient: SupabaseClient | null = null;

export function createClient(): SupabaseClient | null {
  const { supabaseUrl, supabaseKey, configured } = getSupabaseBrowserEnv();
  if (!configured) return null;
  if (!cachedClient) {
    cachedClient = createSupabaseJsClient(supabaseUrl, supabaseKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    });
  }
  return cachedClient;
}

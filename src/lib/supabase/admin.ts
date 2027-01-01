import { createClient } from "@supabase/supabase-js";

/**
 * Server-only admin client. NEVER import in client components.
 * Used exclusively for verified user-initiated account deletion and storage cleanup.
 */
export function getSupabaseAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

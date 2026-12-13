import "server-only";
import { createClient } from "@supabase/supabase-js";

/** Klien service role: melewati RLS. Hanya untuk dispatcher dan webhook. */
export function createAdminClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

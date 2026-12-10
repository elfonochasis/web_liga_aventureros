import { createClient } from "@supabase/supabase-js";
import { supabaseUrl } from "./env";

/** Cliente con service role solo en servidor (baja de cuenta Auth). */
export function createAdminClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("Falta SUPABASE_SERVICE_ROLE_KEY en el servidor.");
  return createClient(supabaseUrl(), key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

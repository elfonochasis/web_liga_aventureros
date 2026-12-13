import { unstable_cache } from "next/cache";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { supabaseKey, supabaseUrl } from "@/lib/supabase/env";

/**
 * Caché de datos PÚBLICOS (lo que ve cualquier visitante): ligas, clasificación,
 * crónicas, gestas, fichas públicas, totales del HUD…
 *
 * Por qué: en producción cada consulta a Supabase cuesta una ida y vuelta y las
 * páginas públicas son las que más se visitan (y las que leen los buscadores).
 * Con esta caché, la mayoría de visitas no tocan la base de datos.
 *
 * Reglas:
 * - Solo datos que un visitante anónimo puede leer: se consultan con un cliente
 *   SIN cookies (rol anon), así que la RLS garantiza que no se cachea nada privado.
 * - Cualquier Server Action que llame a revalidatePath (vía @/lib/revalidate)
 *   invalida también esta caché, así que los cambios se ven al momento.
 * - Además caduca sola cada `revalidate` segundos.
 */
export const PUBLIC_DATA_TAG = "liga-public";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let anonClient: SupabaseClient<any> | null = null;

/** Cliente Supabase anónimo (sin sesión ni cookies). Úsalo solo dentro de cachedPublic. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function publicClient(): SupabaseClient<any> {
  if (!anonClient) {
    anonClient = createClient(supabaseUrl(), supabaseKey(), {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
  }
  return anonClient;
}

/** Envuelve una consulta pública en la caché compartida (etiqueta PUBLIC_DATA_TAG). */
export function cachedPublic<A extends unknown[], R>(
  key: string,
  fn: (...args: A) => Promise<R>,
  revalidate = 300,
) {
  return unstable_cache(fn, ["liga-public", key], { tags: [PUBLIC_DATA_TAG], revalidate });
}

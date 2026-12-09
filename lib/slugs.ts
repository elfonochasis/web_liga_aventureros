/**
 * Generación y resolución de slugs públicos (héroes, compañías, gestas, ligas, crónicas).
 * Las rutas privadas siguen usando UUID.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { slugify } from "@/lib/format";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_RE.test(value.trim());
}

export type PublicSlugTable = "heroes" | "groups" | "mission_reports" | "leagues" | "chronicles";

/** Paths públicos canónicos. */
export function heroPublicPath(slug: string) {
  return `/heroes/${slug}`;
}
export function groupPublicPath(slug: string) {
  return `/grupos/${slug}`;
}
export function gestaPublicPath(slug: string) {
  return `/gestas/${slug}`;
}
export function leaguePublicPath(slug: string) {
  return `/ligas/${slug}`;
}
export function chroniclePublicPath(slug: string) {
  return `/cronicas/${slug}`;
}

const ACTIVITY_BY_TABLE: Partial<
  Record<PublicSlugTable, { entityType: string; toPath: (slug: string) => string }>
> = {
  heroes: { entityType: "hero", toPath: heroPublicPath },
  groups: { entityType: "group", toPath: groupPublicPath },
  mission_reports: { entityType: "gesta", toPath: gestaPublicPath },
  leagues: { entityType: "liga", toPath: leaguePublicPath },
  chronicles: { entityType: "cronica", toPath: chroniclePublicPath },
};

/** Reserva un slug único en la tabla dada (sufijos -2, -3… si hay colisión). */
export async function allocateUniqueSlug(
  supabase: SupabaseClient,
  table: PublicSlugTable,
  label: string,
  opts?: { excludeId?: string; fallback?: string },
): Promise<string> {
  const base = slugify(label) || opts?.fallback || "item";
  for (let i = 0; i < 50; i++) {
    const candidate = i === 0 ? base.slice(0, 80) : `${base.slice(0, 70)}-${i + 1}`;
    let q = supabase.from(table).select("id").eq("slug", candidate).limit(1);
    if (opts?.excludeId) q = q.neq("id", opts.excludeId);
    const { data } = await q;
    if (!data?.length) return candidate;
  }
  return `${base.slice(0, 60)}-${Date.now().toString(36).slice(-6)}`;
}

/**
 * Regenera el slug a partir del nombre/título actual y actualiza `activity_events`
 * si el path público cambia.
 */
export async function regeneratePublicSlug(
  supabase: SupabaseClient,
  table: PublicSlugTable,
  id: string,
  label: string,
  opts?: { fallback?: string; previousSlug?: string | null },
): Promise<string> {
  const slug = await allocateUniqueSlug(supabase, table, label, {
    excludeId: id,
    fallback: opts?.fallback,
  });
  if (opts?.previousSlug && opts.previousSlug !== slug) {
    const meta = ACTIVITY_BY_TABLE[table];
    if (meta) {
      await supabase
        .from("activity_events")
        .update({ url_path: meta.toPath(slug) })
        .eq("entity_type", meta.entityType)
        .eq("entity_id", id);
    }
  }
  return slug;
}

type SlugRow = { id: string; slug: string };

/**
 * Resuelve un param de ruta (slug o UUID legado).
 * Si llega UUID y hay slug, el caller debe redirigir a `canonicalPath`.
 */
export async function resolvePublicSlug(
  supabase: SupabaseClient,
  table: "heroes" | "groups" | "mission_reports",
  param: string,
): Promise<{ row: (SlugRow & Record<string, unknown>) | null; redirectToSlug: string | null }> {
  const key = param.trim();
  if (!key) return { row: null, redirectToSlug: null };

  if (isUuid(key)) {
    const { data } = await supabase.from(table).select("*").eq("id", key).maybeSingle();
    if (!data) return { row: null, redirectToSlug: null };
    const slug = String((data as SlugRow).slug ?? "");
    return {
      row: data as SlugRow & Record<string, unknown>,
      redirectToSlug: slug && slug !== key ? slug : null,
    };
  }

  const { data } = await supabase.from(table).select("*").eq("slug", key).maybeSingle();
  return { row: (data as (SlugRow & Record<string, unknown>) | null) ?? null, redirectToSlug: null };
}

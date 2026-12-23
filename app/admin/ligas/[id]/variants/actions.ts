"use server";

import { revalidatePath } from "@/lib/revalidate";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { humanError, num, safeHttpUrl, str, withMsg } from "@/lib/format";
import type { AdventureReward } from "@/lib/types";

function parseRewards(raw: string | null): AdventureReward[] {
  if (!raw?.trim()) return [];
  try {
    const v = JSON.parse(raw) as unknown;
    if (!Array.isArray(v)) return [];
    return v
      .map((row) => {
        const r = row as Record<string, unknown>;
        const kind = String(r.kind ?? "other") as AdventureReward["kind"];
        return {
          kind: ["gold", "xp", "item", "other"].includes(kind) ? kind : "other",
          amount: typeof r.amount === "number" ? r.amount : undefined,
          catalog_id: typeof r.catalog_id === "string" ? r.catalog_id : null,
          name: typeof r.name === "string" ? r.name : undefined,
          qty: typeof r.qty === "number" ? r.qty : undefined,
          notes: typeof r.notes === "string" ? r.notes : undefined,
        };
      })
      .filter((r) => r.kind === "gold" || r.kind === "xp" || r.name || r.catalog_id);
  } catch {
    return [];
  }
}

/** Crea o actualiza una variante de aventura. */
export async function upsertAdventureVariant(fd: FormData) {
  const { supabase } = await requireRole(["admin"], "/admin");
  const leagueId = str(fd, "league_id")!;
  const adventureId = str(fd, "adventure_id")!;
  const back = `/admin/ligas/${leagueId}#aventuras`;
  const id = str(fd, "variant_id");
  const name = str(fd, "name");
  if (!name) redirect(withMsg(back, "err", "La variante necesita un nombre."));
  const pdfUrl = str(fd, "pdf_url");
  if (pdfUrl && !safeHttpUrl(pdfUrl)) redirect(withMsg(back, "err", "La URL del PDF debe ser http o https."));

  const row = {
    adventure_id: adventureId,
    name,
    sort_index: Math.round(num(fd, "sort_index", 0)),
    briefing: str(fd, "briefing"),
    rewards: parseRewards(str(fd, "rewards_json")),
    rewards_notes: str(fd, "rewards_notes"),
    director_notes: str(fd, "director_notes"),
    pdf_url: pdfUrl,
  };

  // `active` solo via setVariantActive o campo explícito.
  // Crear sin campo → inactiva (hay que activarla a propósito).
  // Actualizar sin campo → no tocar el estado actual.
  const activeRaw = fd.get("active");
  const hasActive = activeRaw === "true" || activeRaw === "false";

  const { error } = id
    ? await supabase
        .from("adventure_variants")
        .update(hasActive ? { ...row, active: activeRaw === "true" } : row)
        .eq("id", id)
    : await supabase
        .from("adventure_variants")
        .insert({ ...row, active: hasActive ? activeRaw === "true" : false });
  if (error) redirect(withMsg(back, "err", humanError(error.message)));
  revalidatePath(`/admin/ligas/${leagueId}`);
  redirect(withMsg(back, "ok", id ? "Variante actualizada." : "Variante creada."));
}

export async function deleteAdventureVariant(fd: FormData) {
  const { supabase } = await requireRole(["admin"], "/admin");
  const leagueId = str(fd, "league_id")!;
  const back = `/admin/ligas/${leagueId}#aventuras`;
  const { error } = await supabase.from("adventure_variants").delete().eq("id", str(fd, "variant_id")!);
  if (error) redirect(withMsg(back, "err", humanError(error.message)));
  revalidatePath(`/admin/ligas/${leagueId}`);
  redirect(withMsg(back, "ok", "Variante eliminada."));
}

export async function setVariantActive(fd: FormData) {
  const { supabase } = await requireRole(["admin"], "/admin");
  const leagueId = str(fd, "league_id")!;
  const back = `/admin/ligas/${leagueId}#aventuras`;
  const { error } = await supabase
    .from("adventure_variants")
    .update({ active: fd.get("active") === "true" })
    .eq("id", str(fd, "variant_id")!);
  if (error) redirect(withMsg(back, "err", humanError(error.message)));
  revalidatePath(`/admin/ligas/${leagueId}`);
  redirect(withMsg(back, "ok", "Variante actualizada."));
}

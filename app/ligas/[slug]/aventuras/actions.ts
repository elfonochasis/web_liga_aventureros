"use server";

import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { humanError, safeHttpUrl, str, withMsg } from "@/lib/format";

/**
 * PDF firmado para admin o director inscrito en la liga de la aventura.
 */
export async function openAdventurePdfForLeague(fd: FormData) {
  const { supabase, user, profile } = await requireRole("any", "/ligas");
  const adventureId = str(fd, "adventure_id");
  const leagueSlug = str(fd, "league_slug") || "";
  const back = leagueSlug ? `/ligas/${leagueSlug}/aventuras/${adventureId}` : "/ligas";
  if (!adventureId) redirect(withMsg(back || "/ligas", "err", "Falta la aventura."));

  const { data: pack } = await supabase.rpc("adventure_staff_pack", { p_adventure_id: adventureId });
  const rows = (pack ?? []) as { pdf_path: string | null; pdf_url: string | null }[];
  const adv = rows[0];
  if (!adv) redirect(withMsg(back, "err", "No tienes acceso a esta aventura."));

  if (adv.pdf_url) {
    const safePdf = safeHttpUrl(adv.pdf_url);
    if (!safePdf) redirect(withMsg(back, "err", "El PDF de esta misión no tiene una URL válida."));
    redirect(safePdf);
  }
  if (!adv.pdf_path) redirect(withMsg(back, "err", "Esta misión aún no tiene PDF adjunto."));

  // Admin o director ya validado por adventure_staff_pack; firmamos con el cliente del usuario.
  void user;
  void profile;
  const { data, error } = await supabase.storage.from("adventure-pdfs").createSignedUrl(adv.pdf_path, 120);
  if (error || !data?.signedUrl) {
    redirect(withMsg(back, "err", humanError(error?.message ?? "No se pudo abrir el PDF.")));
  }
  redirect(data.signedUrl);
}

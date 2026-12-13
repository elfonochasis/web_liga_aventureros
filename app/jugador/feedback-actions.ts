"use server";

import { revalidatePath } from "@/lib/revalidate";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { humanError, num, str, withMsg } from "@/lib/format";
import { awardKarma, KARMA } from "@/lib/karma";

const HOME = "/jugador";

/** Valoración rápida de misión por un jugador de la compañía. */
export async function submitPlayerMissionFeedback(fd: FormData) {
  const { supabase, user } = await requireRole("any", HOME);
  const rid = str(fd, "report_id")!;
  const back = str(fd, "back") || HOME;
  const ratingRaw = Math.round(num(fd, "rating", 0));
  if (ratingRaw < 1 || ratingRaw > 5) redirect(withMsg(back, "err", "Elige una valoración del 1 al 5."));

  const { data: report } = await supabase
    .from("mission_reports")
    .select("id, status, group_id, league_id, adventure_id")
    .eq("id", rid)
    .eq("status", "validado")
    .maybeSingle();
  if (!report) redirect(withMsg(back, "err", "Esa gesta no está validada."));

  const { data: member } = await supabase
    .from("group_members")
    .select("group_id")
    .eq("group_id", report.group_id)
    .eq("player_id", user.id)
    .maybeSingle();
  if (!member) redirect(withMsg(back, "err", "Solo los de la compañía pueden valorar esta gesta."));

  const { error } = await supabase.from("mission_feedback").upsert(
    {
      report_id: rid,
      group_id: report.group_id,
      league_id: report.league_id,
      adventure_id: report.adventure_id,
      author_id: user.id,
      role: "player",
      rating: ratingRaw,
      body: str(fd, "body"),
    },
    { onConflict: "report_id,author_id" },
  );
  if (error) redirect(withMsg(back, "err", humanError(error.message)));

  await awardKarma(supabase, user.id, KARMA.mission_feedback, "mission_feedback", "report", rid);
  revalidatePath(HOME);
  revalidatePath(`/admin/ligas/${report.league_id}/stats`);
  redirect(withMsg(back, "ok", "Valoración anotada. +karma."));
}

/** Encuesta de liga al finalizar. */
export async function submitLeagueFeedback(fd: FormData) {
  const { supabase, user, profile } = await requireRole("any", HOME);
  const leagueId = str(fd, "league_id")!;
  const back = str(fd, "back") || HOME;
  const ratingRaw = Math.round(num(fd, "rating", 0));
  if (ratingRaw < 1 || ratingRaw > 5) redirect(withMsg(back, "err", "Elige una valoración del 1 al 5."));

  const { data: league } = await supabase.from("leagues").select("id, status").eq("id", leagueId).maybeSingle();
  if (!league || league.status !== "finalizada") {
    redirect(withMsg(back, "err", "La encuesta de liga solo abre cuando la liga está finalizada."));
  }

  const role = profile.role === "director" || profile.role === "admin" ? "director" : "player";
  const { data: myGroups } = await supabase.from("group_members").select("group_id").eq("player_id", user.id);
  const memberIds = (myGroups ?? []).map((g) => g.group_id);
  const { data: dirGroups } = await supabase.from("groups").select("id").eq("director_id", user.id);
  const dirIds = (dirGroups ?? []).map((g) => g.id);
  const mine = [...new Set([...memberIds, ...dirIds])];
  if (!mine.length) redirect(withMsg(back, "err", "No participas en ninguna compañía de esa liga."));

  const { data: ok } = await supabase
    .from("league_entries")
    .select("id")
    .eq("league_id", leagueId)
    .eq("status", "aprobada")
    .in("group_id", mine)
    .limit(1)
    .maybeSingle();
  if (!ok) redirect(withMsg(back, "err", "Tu compañía no estuvo admitida en esa liga."));

  const { error } = await supabase.from("league_feedback").upsert(
    {
      league_id: leagueId,
      author_id: user.id,
      role,
      rating: ratingRaw,
      body: str(fd, "body"),
    },
    { onConflict: "league_id,author_id" },
  );
  if (error) redirect(withMsg(back, "err", humanError(error.message)));

  await awardKarma(supabase, user.id, KARMA.league_feedback, "league_feedback", "league", leagueId);
  revalidatePath(HOME);
  revalidatePath(`/admin/ligas/${leagueId}/stats`);
  redirect(withMsg(back, "ok", "Encuesta de liga enviada."));
}

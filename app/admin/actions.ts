"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { formBack, humanError, num, slugify, str, withMsg } from "@/lib/format";
import type { Role } from "@/lib/types";

const ADMIN = "/admin";

async function admin() {
  return requireRole(["admin"], ADMIN);
}

function leagueFields(fd: FormData) {
  const status = str(fd, "status");
  return {
    name: str(fd, "name"),
    tagline: str(fd, "tagline"),
    description: str(fd, "description"),
    game_system: str(fd, "game_system"),
    rules: str(fd, "rules"),
    hero_creation_guidelines: str(fd, "hero_creation_guidelines"),
    periodicity: str(fd, "periodicity"),
    prizes: str(fd, "prizes"),
    banner_url: str(fd, "banner_url"),
    max_level: str(fd, "max_level") ? Math.round(num(fd, "max_level")) : null,
    starts_on: str(fd, "starts_on"),
    ends_on: str(fd, "ends_on"),
    status: (["borrador", "inscripcion", "en_curso", "finalizada"].includes(status ?? "") ? status : "borrador") as string,
    points_per_enemy: num(fd, "points_per_enemy", 1),
    points_per_gold: num(fd, "points_per_gold", 0.01),
    points_per_xp: num(fd, "points_per_xp", 0.01),
    points_per_mission: num(fd, "points_per_mission", 10),
    death_penalty: num(fd, "death_penalty", 25),
  };
}

// ---------------------------------------------------------------- Ligas

export async function createLeague(fd: FormData) {
  const { supabase, user } = await admin();
  const fields = leagueFields(fd);
  if (!fields.name) redirect(withMsg(`${ADMIN}/ligas`, "err", "La liga necesita un nombre."));
  const slug = str(fd, "slug") ? slugify(str(fd, "slug")!) : slugify(fields.name);
  const { data, error } = await supabase.from("leagues").insert({ ...fields, slug, created_by: user.id }).select("id").single();
  if (error) redirect(withMsg(`${ADMIN}/ligas`, "err", humanError(error.message)));
  revalidatePath("/", "layout");
  redirect(withMsg(`${ADMIN}/ligas/${data.id}`, "ok", "Liga creada. Añade ahora sus aventuras."));
}

export async function updateLeague(fd: FormData) {
  const { supabase } = await admin();
  const id = str(fd, "league_id")!;
  const back = `${ADMIN}/ligas/${id}`;
  const fields = leagueFields(fd);
  if (!fields.name) redirect(withMsg(back, "err", "La liga necesita un nombre."));
  const slug = slugify(str(fd, "slug") ?? fields.name);
  const { error } = await supabase.from("leagues").update({ ...fields, slug }).eq("id", id);
  if (error) redirect(withMsg(back, "err", humanError(error.message)));
  revalidatePath("/", "layout");
  redirect(withMsg(back, "ok", "Liga actualizada."));
}

export async function deleteLeague(fd: FormData) {
  const { supabase } = await admin();
  const id = str(fd, "league_id")!;
  if (str(fd, "confirm") !== "BORRAR") redirect(withMsg(`${ADMIN}/ligas/${id}`, "err", "Escribe BORRAR para confirmar."));
  const { error } = await supabase.from("leagues").delete().eq("id", id);
  if (error) redirect(withMsg(`${ADMIN}/ligas/${id}`, "err", humanError(error.message)));
  revalidatePath("/", "layout");
  redirect(withMsg(`${ADMIN}/ligas`, "ok", "La liga ha sido borrada de los anales."));
}

// ---------------------------------------------------------------- Aventuras

function adventureFields(fd: FormData) {
  return {
    title: str(fd, "title"),
    summary: str(fd, "summary"),
    description: str(fd, "description"),
    difficulty: Math.min(5, Math.max(1, Math.round(num(fd, "difficulty", 2)))),
    recommended_level: str(fd, "recommended_level"),
    available_from: str(fd, "available_from"),
    available_until: str(fd, "available_until"),
    order_index: Math.round(num(fd, "order_index", 0)),
  };
}

export async function saveAdventure(fd: FormData) {
  const { supabase } = await admin();
  const leagueId = str(fd, "league_id")!;
  const back = `${ADMIN}/ligas/${leagueId}#aventuras`;
  const advId = str(fd, "adventure_id");
  const fields = adventureFields(fd);
  if (!fields.title) redirect(withMsg(back, "err", "La aventura necesita un título."));
  const { error } = advId
    ? await supabase.from("adventures").update(fields).eq("id", advId)
    : await supabase.from("adventures").insert({ ...fields, league_id: leagueId });
  if (error) redirect(withMsg(back, "err", humanError(error.message)));
  revalidatePath("/", "layout");
  redirect(withMsg(back, "ok", advId ? "Aventura actualizada." : "Nueva aventura publicada."));
}

export async function deleteAdventure(fd: FormData) {
  const { supabase } = await admin();
  const leagueId = str(fd, "league_id")!;
  const back = `${ADMIN}/ligas/${leagueId}#aventuras`;
  const { error } = await supabase.from("adventures").delete().eq("id", str(fd, "adventure_id")!);
  if (error) redirect(withMsg(back, "err", humanError(error.message)));
  revalidatePath("/", "layout");
  redirect(withMsg(back, "ok", "Aventura eliminada."));
}

// ---------------------------------------------------------------- Inscripciones e informes

export async function decideEntry(fd: FormData) {
  const { supabase } = await admin();
  const decision = str(fd, "decision") === "aprobada" ? "aprobada" : "rechazada";
  const { error } = await supabase
    .from("league_entries")
    .update({ status: decision, decided_at: new Date().toISOString() })
    .eq("id", str(fd, "entry_id")!);
  if (error) redirect(withMsg(ADMIN, "err", humanError(error.message)));
  revalidatePath("/", "layout");
  redirect(withMsg(ADMIN, "ok", decision === "aprobada" ? "Compañía admitida en la liga." : "Inscripción rechazada."));
}

export async function setReportStatus(fd: FormData) {
  const { supabase } = await admin();
  const back = formBack(fd, `${ADMIN}/informes`);
  const status = str(fd, "status");
  if (!["pendiente", "validado", "rechazado"].includes(status ?? "")) redirect(withMsg(back, "err", "Estado no válido."));
  const { error } = await supabase
    .from("mission_reports")
    .update({ status, review_notes: str(fd, "review_notes") })
    .eq("id", str(fd, "report_id")!);
  if (error) redirect(withMsg(back, "err", humanError(error.message)));
  revalidatePath("/", "layout");
  redirect(
    withMsg(
      back,
      "ok",
      status === "rechazado"
        ? "Informe anulado: niveles, bajas y puntos de clasificación se han revertido."
        : "Estado del informe actualizado.",
    ),
  );
}

// ---------------------------------------------------------------- Usuarios

export async function setRole(fd: FormData) {
  const { supabase, user } = await admin();
  const back = formBack(fd, `${ADMIN}/usuarios`);
  const target = str(fd, "user_id")!;
  const role = str(fd, "role") as Role | null;
  if (!role || !["admin", "director", "jugador"].includes(role)) redirect(withMsg(back, "err", "Rango no válido."));
  if (target === user.id && role !== "admin") redirect(withMsg(back, "err", "No puedes renunciar a tu propio rango de Gran Maestre desde aquí."));
  const { error } = await supabase.from("profiles").update({ role }).eq("id", target);
  if (error) redirect(withMsg(back, "err", humanError(error.message)));
  revalidatePath(back);
  redirect(withMsg(back, "ok", "Rango actualizado."));
}

export async function deleteGroup(fd: FormData) {
  const { supabase } = await admin();
  const { error } = await supabase.from("groups").delete().eq("id", str(fd, "group_id")!);
  if (error) redirect(withMsg(ADMIN, "err", humanError(error.message)));
  revalidatePath("/", "layout");
  redirect(withMsg(ADMIN, "ok", "Compañía disuelta."));
}

/** Aprueba o rechaza una solicitud de rango Director. */
export async function decideDirectorRequest(fd: FormData) {
  const { supabase, user } = await admin();
  const back = formBack(fd, `${ADMIN}/usuarios`);
  const requestId = str(fd, "request_id");
  const decision = str(fd, "decision") === "aprobada" ? "aprobada" : "rechazada";
  if (!requestId) redirect(withMsg(back, "err", "Falta la solicitud."));

  const { data: req, error: fetchErr } = await supabase
    .from("director_requests")
    .select("id, user_id, status")
    .eq("id", requestId)
    .single();
  if (fetchErr || !req) redirect(withMsg(back, "err", "No se encontró esa solicitud."));
  if (req.status !== "pendiente") redirect(withMsg(back, "err", "Esa solicitud ya fue decidida."));

  if (decision === "aprobada") {
    const { error: roleErr } = await supabase.from("profiles").update({ role: "director" }).eq("id", req.user_id);
    if (roleErr) redirect(withMsg(back, "err", humanError(roleErr.message)));
  }

  const { error } = await supabase
    .from("director_requests")
    .update({
      status: decision,
      decided_at: new Date().toISOString(),
      decided_by: user.id,
      decision_note: str(fd, "decision_note"),
    })
    .eq("id", requestId)
    .eq("status", "pendiente");
  if (error) redirect(withMsg(back, "err", humanError(error.message)));

  revalidatePath(back);
  revalidatePath("/jugador");
  revalidatePath("/director");
  redirect(
    withMsg(
      back,
      "ok",
      decision === "aprobada"
        ? "Rango de Director otorgado. Ya puede fundar compañías."
        : "Solicitud de Director rechazada.",
    ),
  );
}

// ---------------------------------------------------------------- Crónicas

function chronicleFields(fd: FormData) {
  const published = !!fd.get("published");
  return {
    title: str(fd, "title"),
    excerpt: str(fd, "excerpt"),
    body: str(fd, "body") ?? "",
    cover_url: str(fd, "cover_url"),
    league_id: str(fd, "league_id"),
    published,
  };
}

export async function createChronicle(fd: FormData) {
  const { supabase, user } = await admin();
  const f = chronicleFields(fd);
  if (!f.title) redirect(withMsg(`${ADMIN}/cronicas`, "err", "La crónica necesita un título."));
  const slug = `${slugify(f.title)}-${Date.now().toString(36).slice(-4)}`;
  const { data, error } = await supabase
    .from("chronicles")
    .insert({ ...f, slug, author_id: user.id, published_at: f.published ? new Date().toISOString() : null })
    .select("id")
    .single();
  if (error) redirect(withMsg(`${ADMIN}/cronicas`, "err", humanError(error.message)));
  revalidatePath("/", "layout");
  redirect(withMsg(`${ADMIN}/cronicas/${data.id}`, "ok", f.published ? "Crónica publicada." : "Borrador guardado."));
}

export async function updateChronicle(fd: FormData) {
  const { supabase } = await admin();
  const id = str(fd, "chronicle_id")!;
  const back = `${ADMIN}/cronicas/${id}`;
  const f = chronicleFields(fd);
  if (!f.title) redirect(withMsg(back, "err", "La crónica necesita un título."));
  const { data: prev } = await supabase.from("chronicles").select("published_at").eq("id", id).single();
  const published_at = f.published ? prev?.published_at ?? new Date().toISOString() : null;
  const { error } = await supabase.from("chronicles").update({ ...f, published_at }).eq("id", id);
  if (error) redirect(withMsg(back, "err", humanError(error.message)));
  revalidatePath("/", "layout");
  redirect(withMsg(back, "ok", "Crónica guardada."));
}

export async function deleteChronicle(fd: FormData) {
  const { supabase } = await admin();
  const { error } = await supabase.from("chronicles").delete().eq("id", str(fd, "chronicle_id")!);
  if (error) redirect(withMsg(`${ADMIN}/cronicas`, "err", humanError(error.message)));
  revalidatePath("/", "layout");
  redirect(withMsg(`${ADMIN}/cronicas`, "ok", "Crónica destruida."));
}

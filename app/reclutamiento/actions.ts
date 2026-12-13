"use server";

import { revalidatePath } from "@/lib/revalidate";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { formBack, humanError, num, str, withMsg } from "@/lib/format";
import type { RecruitmentKind, RecruitmentModality } from "@/lib/types";

const BOARD = "/reclutamiento";

const KINDS: RecruitmentKind[] = ["company_seeking_players", "player_seeking_table"];
const MODALITIES: RecruitmentModality[] = ["online", "presencial", "ambas"];

function parseKind(raw: string | null): RecruitmentKind | null {
  return raw && KINDS.includes(raw as RecruitmentKind) ? (raw as RecruitmentKind) : null;
}

function parseModality(raw: string | null): RecruitmentModality {
  if (raw && MODALITIES.includes(raw as RecruitmentModality)) return raw as RecruitmentModality;
  return "ambas";
}

/** Publica un anuncio en el tablón de reclutamiento. */
export async function createPost(fd: FormData) {
  const { supabase, user, profile } = await requireRole("any", BOARD);
  const back = formBack(fd, BOARD);
  const kind = parseKind(str(fd, "kind"));
  if (!kind) redirect(withMsg(back, "err", "Tipo de anuncio no válido."));

  const title = str(fd, "title");
  if (!title || title.length > 120) redirect(withMsg(back, "err", "El título debe tener entre 1 y 120 caracteres."));

  const modality = parseModality(str(fd, "modality"));
  const body = str(fd, "body");
  const region = str(fd, "region");
  const province = str(fd, "province");
  const city = str(fd, "city");
  const contact_note = str(fd, "contact_note");
  const expires_on = str(fd, "expires_on");
  const slotsRaw = str(fd, "slots_needed");
  const slots_needed = slotsRaw ? Math.max(1, Math.round(num(fd, "slots_needed", 1))) : null;

  let group_id: string | null = null;
  if (kind === "company_seeking_players") {
    group_id = str(fd, "group_id");
    if (!group_id) redirect(withMsg(back, "err", "Las mesas deben indicar su compañía."));
    const { data: group } = await supabase.from("groups").select("director_id").eq("id", group_id).maybeSingle();
    if (!group) redirect(withMsg(back, "err", "Compañía no encontrada."));
    if (group.director_id !== user.id && profile.role !== "admin") {
      redirect(withMsg(back, "err", "Solo el director de esa compañía puede publicar por ella."));
    }
  }

  const row = {
    author_id: user.id,
    kind,
    group_id,
    modality,
    region,
    province,
    city,
    title,
    body,
    slots_needed,
    contact_note,
    expires_on,
    status: "abierto" as const,
  };

  const { error } = await supabase.from("recruitment_posts").insert(row);
  if (error) redirect(withMsg(back, "err", humanError(error.message)));

  revalidatePath(BOARD);
  revalidatePath(back);
  redirect(withMsg(back, "ok", "Tu llamada ya cuelga del tablón. ¡Que venga gente buena!"));
}

/** Cierra un anuncio (autor o admin). */
export async function closePost(fd: FormData) {
  const { supabase, user, profile } = await requireRole("any", BOARD);
  const back = formBack(fd, BOARD);
  const postId = str(fd, "post_id");
  if (!postId) redirect(withMsg(back, "err", "Anuncio no válido."));

  const { data: post } = await supabase.from("recruitment_posts").select("author_id, status").eq("id", postId).maybeSingle();
  if (!post) redirect(withMsg(back, "err", "No encontramos ese anuncio."));
  if (post.author_id !== user.id && profile.role !== "admin") {
    redirect(withMsg(back, "err", "Solo quien lo publicó puede darlo por cubierto."));
  }
  if (post.status === "cerrado") redirect(withMsg(back, "ok", "Ese anuncio ya estaba cerrado."));

  const { error } = await supabase.from("recruitment_posts").update({ status: "cerrado" }).eq("id", postId);
  if (error) redirect(withMsg(back, "err", humanError(error.message)));

  revalidatePath(BOARD);
  revalidatePath(back);
  redirect(withMsg(back, "ok", "Anuncio retirado del tablón."));
}
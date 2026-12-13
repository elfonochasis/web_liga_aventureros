"use server";

import { revalidatePath } from "@/lib/revalidate";
import { createClient } from "@/lib/supabase/server";
import { getViewer } from "@/lib/auth";

function str(fd: FormData, key: string) {
  const v = fd.get(key);
  return typeof v === "string" ? v.trim() : "";
}

/** Alterna like sobre un objetivo social. */
export async function toggleLike(fd: FormData) {
  const { profile } = await getViewer();
  if (!profile) return { ok: false as const, error: "Debes iniciar sesión." };
  const targetType = str(fd, "target_type");
  const targetId = str(fd, "target_id");
  const path = str(fd, "path") || "/";
  if (!targetType || !targetId) return { ok: false as const, error: "Objetivo inválido." };

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("social_likes")
    .select("id")
    .eq("user_id", profile.id)
    .eq("target_type", targetType)
    .eq("target_id", targetId)
    .maybeSingle();

  if (existing) {
    await supabase.from("social_likes").delete().eq("id", existing.id);
  } else {
    await supabase.from("social_likes").insert({
      user_id: profile.id,
      target_type: targetType,
      target_id: targetId,
    });
  }
  revalidatePath(path);
  return { ok: true as const };
}

/** Publica un comentario corto. */
export async function addComment(fd: FormData) {
  const { profile } = await getViewer();
  if (!profile) return { ok: false as const, error: "Debes iniciar sesión." };
  const targetType = str(fd, "target_type");
  const targetId = str(fd, "target_id");
  const body = str(fd, "body");
  const path = str(fd, "path") || "/";
  if (!targetType || !targetId || body.length < 1 || body.length > 500) {
    return { ok: false as const, error: "Comentario inválido (1–500 caracteres)." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("social_comments").insert({
    user_id: profile.id,
    target_type: targetType,
    target_id: targetId,
    body,
  });
  if (error) return { ok: false as const, error: error.message };
  revalidatePath(path);
  return { ok: true as const };
}

/** Soft-delete de comentario (autor o admin). */
export async function deleteComment(fd: FormData) {
  const { profile } = await getViewer();
  if (!profile) return { ok: false as const, error: "Debes iniciar sesión." };
  const id = str(fd, "comment_id");
  const path = str(fd, "path") || "/";
  if (!id) return { ok: false as const, error: "Comentario inválido." };

  const supabase = await createClient();
  const { data: row } = await supabase.from("social_comments").select("user_id").eq("id", id).maybeSingle();
  if (!row) return { ok: false as const, error: "No encontrado." };
  if (row.user_id !== profile.id && profile.role !== "admin") {
    return { ok: false as const, error: "Sin permiso." };
  }
  await supabase.from("social_comments").update({ deleted_at: new Date().toISOString() }).eq("id", id);
  revalidatePath(path);
  return { ok: true as const };
}

/** Seguir / dejar de seguir compañía. */
export async function toggleFollowGroup(fd: FormData) {
  const { profile } = await getViewer();
  if (!profile) return { ok: false as const, error: "Debes iniciar sesión." };
  const groupId = str(fd, "group_id");
  const path = str(fd, "path") || "/";
  if (!groupId) return { ok: false as const, error: "Compañía inválida." };

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("group_follows")
    .select("id")
    .eq("user_id", profile.id)
    .eq("group_id", groupId)
    .maybeSingle();

  if (existing) {
    await supabase.from("group_follows").delete().eq("id", existing.id);
  } else {
    await supabase.from("group_follows").insert({ user_id: profile.id, group_id: groupId });
  }
  revalidatePath(path);
  revalidatePath("/jugador");
  return { ok: true as const };
}

"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { humanError, str, withMsg } from "@/lib/format";

const HOME = "/jugador";

function heroFields(fd: FormData) {
  return {
    name: str(fd, "name"),
    ancestry: str(fd, "ancestry"),
    class: str(fd, "class"),
    alignment: str(fd, "alignment"),
    portrait_url: str(fd, "portrait_url"),
    backstory: str(fd, "backstory"),
    group_id: str(fd, "group_id"),
  };
}

export async function createHero(fd: FormData) {
  const { supabase, user } = await requireRole("any", HOME);
  const fields = heroFields(fd);
  if (!fields.name) redirect(withMsg(HOME, "err", "Todo héroe necesita un nombre."));
  const { data, error } = await supabase
    .from("heroes")
    .insert({ ...fields, owner_id: user.id })
    .select("id")
    .single();
  if (error) redirect(withMsg(HOME, "err", humanError(error.message)));
  revalidatePath(HOME);
  redirect(withMsg(`${HOME}/heroes/${data.id}`, "ok", `${fields.name} ha sido forjado. Tu director debe validarlo antes de su primera misión.`));
}

export async function updateHero(fd: FormData) {
  const { supabase } = await requireRole("any", HOME);
  const id = str(fd, "hero_id")!;
  const back = `${HOME}/heroes/${id}`;
  const fields = heroFields(fd);
  if (!fields.name) redirect(withMsg(back, "err", "El nombre no puede quedar en blanco."));
  const { error } = await supabase.from("heroes").update(fields).eq("id", id);
  if (error) redirect(withMsg(back, "err", humanError(error.message)));
  revalidatePath(back);
  redirect(withMsg(back, "ok", "Hoja de personaje actualizada."));
}

export async function setEpitaph(fd: FormData) {
  const { supabase } = await requireRole("any", HOME);
  const id = str(fd, "hero_id")!;
  const back = `${HOME}/heroes/${id}`;
  const { error } = await supabase
    .from("heroes")
    .update({ epitaph: str(fd, "epitaph"), portrait_url: str(fd, "portrait_url"), backstory: str(fd, "backstory") })
    .eq("id", id);
  if (error) redirect(withMsg(back, "err", humanError(error.message)));
  revalidatePath("/cementerio");
  redirect(withMsg(back, "ok", "Las palabras han sido grabadas en la piedra."));
}

export async function retireHero(fd: FormData) {
  const { supabase } = await requireRole("any", HOME);
  const id = str(fd, "hero_id")!;
  const { error } = await supabase.from("heroes").update({ status: "retirado" }).eq("id", id).eq("status", "activo");
  if (error) redirect(withMsg(`${HOME}/heroes/${id}`, "err", humanError(error.message)));
  revalidatePath(HOME);
  redirect(withMsg(HOME, "ok", "Tu héroe cuelga la espada. Que disfrute de su retiro en la taberna."));
}

export async function unretireHero(fd: FormData) {
  const { supabase } = await requireRole("any", HOME);
  const id = str(fd, "hero_id")!;
  const { error } = await supabase.from("heroes").update({ status: "activo", retired_at: null }).eq("id", id).eq("status", "retirado");
  if (error) redirect(withMsg(`${HOME}/heroes/${id}`, "err", humanError(error.message)));
  revalidatePath(HOME);
  redirect(withMsg(`${HOME}/heroes/${id}`, "ok", "¡El viejo aventurero vuelve a los caminos!"));
}

export async function deleteHero(fd: FormData) {
  const { supabase } = await requireRole("any", HOME);
  const id = str(fd, "hero_id")!;
  const { error, count } = await supabase.from("heroes").delete({ count: "exact" }).eq("id", id);
  if (error || !count) redirect(withMsg(`${HOME}/heroes/${id}`, "err", error ? humanError(error.message) : "Solo puedes borrar héroes que aún no han sido validados."));
  revalidatePath(HOME);
  redirect(withMsg(HOME, "ok", "El héroe ha sido borrado de los registros."));
}

export async function joinGroup(fd: FormData) {
  const { supabase } = await requireRole("any", HOME);
  const code = str(fd, "code");
  if (!code) redirect(withMsg(HOME, "err", "Introduce el código que te ha dado tu director."));
  const { error } = await supabase.rpc("join_group", { invite_code: code });
  if (error) redirect(withMsg(HOME, "err", humanError(error.message)));
  revalidatePath(HOME);
  redirect(withMsg(HOME, "ok", "Te has unido a la compañía. Ya puedes asignarle tus héroes."));
}

export async function leaveGroup(fd: FormData) {
  const { supabase, user } = await requireRole("any", HOME);
  const gid = str(fd, "group_id")!;
  const { error } = await supabase.from("group_members").delete().eq("group_id", gid).eq("player_id", user.id);
  if (error) redirect(withMsg(HOME, "err", humanError(error.message)));
  revalidatePath(HOME);
  redirect(withMsg(HOME, "ok", "Has abandonado la compañía."));
}

export async function updateProfile(fd: FormData) {
  const { supabase, user } = await requireRole("any", HOME);
  const display_name = str(fd, "display_name");
  if (!display_name) redirect(withMsg(HOME, "err", "Tu nombre no puede quedar en blanco."));
  const { error } = await supabase
    .from("profiles")
    .update({ display_name, bio: str(fd, "bio"), avatar_url: str(fd, "avatar_url") })
    .eq("id", user.id);
  if (error) redirect(withMsg(HOME, "err", humanError(error.message)));
  revalidatePath("/", "layout");
  redirect(withMsg(HOME, "ok", "Perfil actualizado."));
}

/** Solicita el rango de Director de Juego (solo aventureros sin solicitud pendiente). */
export async function requestDirector(fd: FormData) {
  const { supabase, user, profile } = await requireRole("any", HOME);
  if (profile.role !== "jugador") {
    redirect(withMsg(HOME, "err", "Solo un aventurero puede solicitar el rango de Director."));
  }
  const motivation = str(fd, "motivation");
  const note = motivation && motivation.length > 500 ? motivation.slice(0, 500) : motivation;
  const { error } = await supabase.from("director_requests").insert({
    user_id: user.id,
    motivation: note,
    status: "pendiente",
  });
  if (error) {
    if (/unique|duplicate/i.test(error.message)) {
      redirect(withMsg(HOME, "err", "Ya tienes una solicitud pendiente ante el Gran Maestre."));
    }
    if (/relation|does not exist|schema cache/i.test(error.message)) {
      redirect(withMsg(HOME, "err", "El Consejo aún no tiene el libro de solicitudes. Falta aplicar la migración director_requests en Supabase."));
    }
    redirect(withMsg(HOME, "err", humanError(error.message)));
  }
  revalidatePath(HOME);
  revalidatePath("/admin");
  revalidatePath("/admin/usuarios");
  redirect(withMsg(HOME, "ok", "Solicitud enviada. Aparecerá en el Salón del Consejo para que el Gran Maestre decida."));
}

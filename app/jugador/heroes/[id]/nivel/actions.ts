"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { humanError, str, withMsg } from "@/lib/format";

type LevelUpResult = {
  level: number;
  hp_gained: number;
  hp_roll: number;
  con_mod: number;
  hit_die: number;
};

/** Confirma subida de nivel vía RPC atómica (valida PX y aplica PG en BD). */
export async function confirmLevelUp(fd: FormData) {
  const { supabase, user } = await requireRole("any", "/jugador");
  const heroId = str(fd, "hero_id")!;
  const back = `/jugador/heroes/${heroId}/nivel`;

  const { data: hero } = await supabase.from("heroes").select("id").eq("id", heroId).eq("owner_id", user.id).maybeSingle();
  if (!hero) redirect(withMsg(`/jugador/heroes/${heroId}`, "err", "Héroe no encontrado."));

  const { data, error } = await supabase.rpc("hero_confirm_level_up", { p_hero_id: heroId });
  if (error) redirect(withMsg(back, "err", humanError(error.message)));

  const r = data as LevelUpResult;
  const mod = r.con_mod >= 0 ? `+${r.con_mod}` : String(r.con_mod);
  revalidatePath(`/jugador/heroes/${heroId}`);
  revalidatePath(`/heroes/${heroId}`);
  redirect(
    withMsg(
      `/jugador/heroes/${heroId}`,
      "ok",
      `¡Nivel ${r.level}! +${r.hp_gained} PG (1d${r.hit_die}=${r.hp_roll}${mod}).`,
    ),
  );
}

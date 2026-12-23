"use server";

import { revalidatePath } from "@/lib/revalidate";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { humanError, str, withMsg } from "@/lib/format";
import { assertHeroEditableByOwner, HERO_LOCKED_MSG, invalidateHeroValidation } from "@/lib/heroes/editable";
import { heroPublicPath } from "@/lib/slugs";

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

  try {
    await assertHeroEditableByOwner(supabase, heroId, user.id);
  } catch (e) {
    redirect(
      withMsg(
        `/jugador/heroes/${heroId}`,
        "err",
        humanError(e instanceof Error ? e.message : HERO_LOCKED_MSG),
      ),
    );
  }

  const { data, error } = await supabase.rpc("hero_confirm_level_up", { p_hero_id: heroId });
  if (error) redirect(withMsg(back, "err", humanError(error.message)));
  await invalidateHeroValidation(supabase, heroId);

  const r = data as LevelUpResult;
  const mod = r.con_mod >= 0 ? `+${r.con_mod}` : String(r.con_mod);
  const { data: slugRow } = await supabase.from("heroes").select("slug").eq("id", heroId).maybeSingle();

  revalidatePath(`/jugador/heroes/${heroId}`);
  if (slugRow?.slug) revalidatePath(heroPublicPath(slugRow.slug));
  redirect(
    withMsg(
      `/jugador/heroes/${heroId}`,
      "ok",
      `¡Nivel ${r.level}! +${r.hp_gained} PG (1d${r.hit_die}=${r.hp_roll}${mod}).`,
    ),
  );
}

"use server";

import { revalidatePath } from "@/lib/revalidate";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { humanError, str, withMsg } from "@/lib/format";
import { assertHeroEditableByOwner, HERO_LOCKED_MSG } from "@/lib/heroes/editable";

type ShopRpcResult = { price: number; name: string };

/** Compra atómica vía RPC `shop_buy_listing` (oro + inventario + stock). */
export async function buyFromShop(fd: FormData) {
  const { supabase, user } = await requireRole("any", "/jugador");
  const listingId = str(fd, "listing_id")!;
  const heroId = str(fd, "hero_id")!;
  const slug = str(fd, "league_slug")!;
  const back = `/ligas/${slug}/tienda?hero=${heroId}`;

  try {
    await assertHeroEditableByOwner(supabase, heroId, user.id);
  } catch (e) {
    redirect(withMsg(back, "err", humanError(e instanceof Error ? e.message : HERO_LOCKED_MSG)));
  }

  const { data, error } = await supabase.rpc("shop_buy_listing", {
    p_listing_id: listingId,
    p_hero_id: heroId,
  });
  if (error) redirect(withMsg(back, "err", humanError(error.message)));

  const result = data as ShopRpcResult;
  revalidatePath(back);
  revalidatePath(`/jugador/heroes/${heroId}`);
  redirect(withMsg(back, "ok", `Comprado «${result.name}» por ${result.price} mo.`));
}

/** Venta atómica vía RPC `shop_sell_inventory`. */
export async function sellToShop(fd: FormData) {
  const { supabase, user } = await requireRole("any", "/jugador");
  const invId = str(fd, "inventory_id")!;
  const heroId = str(fd, "hero_id")!;
  const leagueId = str(fd, "league_id")!;
  const slug = str(fd, "league_slug")!;
  const back = `/ligas/${slug}/tienda?hero=${heroId}`;

  try {
    await assertHeroEditableByOwner(supabase, heroId, user.id);
  } catch (e) {
    redirect(withMsg(back, "err", humanError(e instanceof Error ? e.message : HERO_LOCKED_MSG)));
  }

  const { data, error } = await supabase.rpc("shop_sell_inventory", {
    p_inventory_id: invId,
    p_hero_id: heroId,
    p_league_id: leagueId,
  });
  if (error) redirect(withMsg(back, "err", humanError(error.message)));

  const result = data as ShopRpcResult;
  revalidatePath(back);
  revalidatePath(`/jugador/heroes/${heroId}`);
  redirect(withMsg(back, "ok", `Vendido «${result.name}» por ${result.price} mo.`));
}

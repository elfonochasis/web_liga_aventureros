"use server";

import { revalidatePath } from "@/lib/revalidate";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { humanError, num, str, withMsg } from "@/lib/format";

/** Alta / edición de stock de la tienda de liga (Consejo). */
export async function upsertShopListing(fd: FormData) {
  const { supabase } = await requireRole(["admin"], "/admin");
  const leagueId = str(fd, "league_id")!;
  const back = `/admin/ligas/${leagueId}/tienda`;
  const id = str(fd, "listing_id");
  const name = str(fd, "name");
  if (!name) redirect(withMsg(back, "err", "Falta el nombre del objeto."));

  const row = {
    league_id: leagueId,
    catalog_item_id: str(fd, "catalog_item_id") || null,
    name,
    kind: str(fd, "kind") || "gear",
    base_price: Math.max(0, num(fd, "base_price")),
    stock: str(fd, "stock") === "" || str(fd, "stock") == null ? null : Math.max(0, Math.round(num(fd, "stock"))),
    source: "admin" as const,
    active: fd.get("active") !== "false",
    stats: {},
  };

  const { error } = id
    ? await supabase.from("league_shop_listings").update(row).eq("id", id)
    : await supabase.from("league_shop_listings").insert(row);
  if (error) redirect(withMsg(back, "err", humanError(error.message)));
  revalidatePath(back);
  redirect(withMsg(back, "ok", id ? "Listing actualizado." : "Objeto añadido a la tienda."));
}

export async function setListingActive(fd: FormData) {
  const { supabase } = await requireRole(["admin"], "/admin");
  const leagueId = str(fd, "league_id")!;
  const back = `/admin/ligas/${leagueId}/tienda`;
  const { error } = await supabase
    .from("league_shop_listings")
    .update({ active: fd.get("active") === "true" })
    .eq("id", str(fd, "listing_id")!);
  if (error) redirect(withMsg(back, "err", humanError(error.message)));
  revalidatePath(back);
  redirect(withMsg(back, "ok", "Stock actualizado."));
}

export async function addFromCatalog(fd: FormData) {
  const { supabase } = await requireRole(["admin"], "/admin");
  const leagueId = str(fd, "league_id")!;
  const back = `/admin/ligas/${leagueId}/tienda`;
  const catalogId = str(fd, "catalog_item_id");
  if (!catalogId) redirect(withMsg(back, "err", "Elige un objeto del catálogo."));

  const { data: item, error: e1 } = await supabase.from("rule_items").select("*").eq("id", catalogId).maybeSingle();
  if (e1 || !item) redirect(withMsg(back, "err", "Objeto no encontrado en rule_items."));

  const { error } = await supabase.from("league_shop_listings").insert({
    league_id: leagueId,
    catalog_item_id: item.id,
    name: item.name,
    kind: item.kind,
    base_price: item.cost ?? 0,
    stock: str(fd, "stock") ? Math.max(0, Math.round(num(fd, "stock"))) : null,
    source: "admin",
    active: true,
    stats: (item.data as object) ?? {},
  });
  if (error) redirect(withMsg(back, "err", humanError(error.message)));
  revalidatePath(back);
  redirect(withMsg(back, "ok", `${item.name} añadido al escaparate.`));
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { AdminNav } from "@/components/AdminNav";
import { Flash, PageHeading, Panel } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import type { League, LeagueShopListing } from "@/lib/types";
import { addFromCatalog, setListingActive, upsertShopListing } from "./actions";

export const metadata: Metadata = { title: "Tienda de liga · Consejo" };

export default async function AdminLeagueShopPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; err?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const { supabase } = await requireRole(["admin"], `/admin/ligas/${id}/tienda`);
  const { data: league } = await supabase.from("leagues").select("*").eq("id", id).maybeSingle();
  if (!league) notFound();
  const L = league as League;

  const [{ data: listings }, { data: catalog }] = await Promise.all([
    supabase.from("league_shop_listings").select("*").eq("league_id", id).order("name"),
    supabase
      .from("rule_items")
      .select("id, name, kind, cost, game_system")
      .eq("game_system", L.game_system)
      .eq("active", true)
      .order("name")
      .limit(400),
  ]);
  const rows = (listings ?? []) as LeagueShopListing[];

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <AdminNav current="/admin/ligas" />
      <Link href={`/admin/ligas/${id}`} className="btn btn-ghost btn-sm mb-6">
        ← Liga
      </Link>
      <PageHeading
        title={`Tienda · ${L.name}`}
        subtitle={
          L.shop_enabled
            ? `Compra ×${L.shop_buy_rate} ±${L.shop_buy_variance_pct}% · Venta ×${L.shop_sell_rate} ±${L.shop_sell_variance_pct}%`
            : "Tienda desactivada — actívala en el edicto de la liga"
        }
        icon="open-treasure-chest"
      />
      <Flash ok={sp.ok} err={sp.err} />
      {!L.shop_enabled && (
        <p className="mb-4 text-sm t-red">
          Activa «Tienda de la liga» en el formulario de la liga para que los jugadores compren.
        </p>
      )}

      <Panel title="Añadir desde catálogo BD" className="mb-8">
        <form action={addFromCatalog} className="flex flex-wrap items-end gap-3">
          <input type="hidden" name="league_id" value={id} />
          <label className="field min-w-[240px] flex-1">
            <span>Objeto</span>
            <select className="input" name="catalog_item_id" required>
              <option value="">— Elegir —</option>
              {(catalog ?? []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.kind} · {c.cost ?? 0} mo)
                </option>
              ))}
            </select>
          </label>
          <label className="field w-28">
            <span>Stock</span>
            <input className="input" name="stock" type="number" min={0} placeholder="∞" />
          </label>
          <SubmitButton>Añadir</SubmitButton>
        </form>
      </Panel>

      <Panel title="Stock actual">
        {rows.length === 0 && <p className="text-muted">Sin listings. Añade objetos del catálogo.</p>}
        <ul className="flex flex-col gap-3">
          {rows.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-light pb-2">
              <div>
                <p className="font-heading text-gold-bright">
                  {r.name}
                  {!r.active && " · inactivo"}
                </p>
                <p className="text-xs text-muted">
                  {r.kind} · base {r.base_price} mo · stock {r.stock == null ? "∞" : r.stock} · {r.source}
                  {r.catalog_item_id ? ` · ${r.catalog_item_id}` : ""}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <form action={upsertShopListing} className="flex flex-wrap items-end gap-2">
                  <input type="hidden" name="league_id" value={id} />
                  <input type="hidden" name="listing_id" value={r.id} />
                  <input type="hidden" name="name" value={r.name} />
                  <input type="hidden" name="kind" value={r.kind} />
                  <input type="hidden" name="catalog_item_id" value={r.catalog_item_id ?? ""} />
                  <label className="field w-24">
                    <span>Precio</span>
                    <input className="input" name="base_price" type="number" defaultValue={r.base_price} />
                  </label>
                  <label className="field w-20">
                    <span>Stock</span>
                    <input className="input" name="stock" type="number" defaultValue={r.stock ?? ""} placeholder="∞" />
                  </label>
                  <SubmitButton className="btn-sm">Guardar</SubmitButton>
                </form>
                <form action={setListingActive}>
                  <input type="hidden" name="league_id" value={id} />
                  <input type="hidden" name="listing_id" value={r.id} />
                  <input type="hidden" name="active" value={r.active ? "false" : "true"} />
                  <SubmitButton className="btn-ghost btn-sm">{r.active ? "Desactivar" : "Activar"}</SubmitButton>
                </form>
              </div>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}

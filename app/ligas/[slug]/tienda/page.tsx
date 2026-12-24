import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getViewer } from "@/lib/auth";
import { Flash, PageHeading, PageShell, Panel } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import type { Hero, HeroInventoryItem, League, LeagueShopListing } from "@/lib/types";
import { findItem, resolveGameSystem } from "@/lib/rules";
import { hydrateRules } from "@/lib/rules/db";
import { priceBuy, priceSell } from "@/lib/shop";
import { ItemRuleCard, GenericRuleCard } from "@/components/RuleCard";
import { buyFromShop, sellToShop } from "./actions";

export const metadata: Metadata = { title: "Tienda de la liga", robots: { index: false, follow: true } };

export default async function LeagueShopPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ ok?: string; err?: string; hero?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const supabase = await createClient();
  const { user } = await getViewer();

  const { data: league } = await supabase.from("leagues").select("*").eq("slug", slug).maybeSingle();
  if (!league) notFound();
  const L = league as League;
  await hydrateRules();
  if (!L.shop_enabled) {
    return (
      <PageShell width="read">
        <PageHeading level={2} title="Tienda cerrada" subtitle={L.name} icon="open-treasure-chest" />
        <p className="text-muted">El Consejo aún no ha abierto el mercado de esta liga.</p>
        <Link href={`/ligas/${slug}`} className="btn btn-ghost mt-4">
          ← Liga
        </Link>
      </PageShell>
    );
  }

  const [{ data: listings }, heroesRes] = await Promise.all([
    supabase.from("league_shop_listings").select("*").eq("league_id", L.id).eq("active", true).order("name"),
    user
      ? supabase
          .from("heroes")
          .select("id, name, gold, status, group_id")
          .eq("owner_id", user.id)
          .neq("status", "caido")
          .order("name")
      : Promise.resolve({ data: [] as { id: string; name: string; gold: number; status: string; group_id: string | null }[] }),
  ]);
  const shop = (listings ?? []) as LeagueShopListing[];
  const gameSystem = resolveGameSystem(L.game_system);
  const heroes = (heroesRes.data ?? []) as Pick<Hero, "id" | "name" | "gold" | "status" | "group_id">[];
  const heroId = sp.hero && heroes.some((h) => h.id === sp.hero) ? sp.hero : heroes[0]?.id;
  const hero = heroes.find((h) => h.id === heroId);

  let inventory: HeroInventoryItem[] = [];
  if (heroId) {
    const { data: inv } = await supabase.from("hero_inventory").select("*").eq("hero_id", heroId).order("name");
    inventory = (inv ?? []) as HeroInventoryItem[];
  }

  return (
    <PageShell width="list">
      <PageHeading
        level={2}
        title="Mercado de la liga"
        subtitle={`Compra y vende equipo con héroes no validados. Compra ~${Math.round(L.shop_buy_rate * 100)}% · venta ~${Math.round(L.shop_sell_rate * 100)}% (± variación).`}
        icon="open-treasure-chest"
        helpKey="tienda"
      />
      <Flash ok={sp.ok} err={sp.err} />

      {!user && (
        <p className="mb-6 text-muted">
          <Link href="/login" className="text-gold">
            Entra
          </Link>{" "}
          con un héroe para comprar o vender.
        </p>
      )}

      {heroes.length > 0 && (
        /* Un héroe se elige por enlace: el select anterior no navegaba. */
        <nav className="mb-4 flex flex-wrap gap-2" aria-label="Héroe comprador">
          {heroes.map((h) => (
            <Link
              key={h.id}
              href={`/ligas/${slug}/tienda?hero=${h.id}`}
              className={`btn btn-sm ${h.id === heroId ? "btn-blood" : "btn-ghost"}`}
            >
              {h.name} · {h.gold} mo
            </Link>
          ))}
        </nav>
      )}

      <div className="grid items-start gap-4 lg:grid-cols-2">
      <Panel title="Escaparate">
        {shop.length === 0 && <p className="text-muted">El almacén está vacío.</p>}
        <ul className="flex flex-col gap-2">
          {shop.map((r) => {
            const preview = priceBuy(Number(r.base_price), L, () => 0.5);
            const stockLabel = r.stock == null ? "∞" : r.stock;
            const shopMeta = `~${preview} mo · stock ${stockLabel}${r.source === "player_sale" ? " · venta de aventurero" : ""}`;
            const catalogItem =
              r.catalog_item_id ? findItem(gameSystem, r.catalog_item_id) : undefined;
            const buyActions =
              hero &&
              (r.stock === 0 ? (
                <span className="text-xs text-muted">Agotado</span>
              ) : (
                <form action={buyFromShop}>
                  <input type="hidden" name="listing_id" value={r.id} />
                  <input type="hidden" name="hero_id" value={hero.id} />
                  <input type="hidden" name="league_slug" value={slug} />
                  <SubmitButton className="btn-sm">Comprar</SubmitButton>
                </form>
              ));
            return (
              <li key={r.id}>
                {catalogItem ? (
                  <ItemRuleCard
                    item={catalogItem}
                    actions={
                      <>
                        <span className="text-xs text-muted tabular-nums">{shopMeta}</span>
                        {buyActions}
                      </>
                    }
                  />
                ) : (
                  <GenericRuleCard title={r.name} meta={shopMeta} actions={buyActions || undefined} />
                )}
              </li>
            );
          })}
        </ul>
      </Panel>

      {hero ? (
        <Panel title={`Vender desde ${hero.name}`}>
          {inventory.length === 0 && <p className="text-muted">Inventario vacío.</p>}
          <ul className="flex flex-col gap-2">
            {inventory.map((item) => {
              const preview = priceSell(1, L, () => 0.5);
              void preview;
              return (
                <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-light pb-2">
                  <span>
                    {item.qty}× {item.name}
                  </span>
                  <form action={sellToShop}>
                    <input type="hidden" name="inventory_id" value={item.id} />
                    <input type="hidden" name="hero_id" value={hero.id} />
                    <input type="hidden" name="league_id" value={L.id} />
                    <input type="hidden" name="league_slug" value={slug} />
                    <SubmitButton className="btn-ghost btn-sm">Vender</SubmitButton>
                  </form>
                </li>
              );
            })}
          </ul>
        </Panel>
      ) : (
        <Panel title="Vender">
          <p className="text-muted">Elige un héroe para ver su inventario.</p>
        </Panel>
      )}
      </div>
    </PageShell>
  );
}

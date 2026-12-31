import type { Hero, HeroInventoryItem } from "@/lib/types";
import type { SystemBundle } from "@/lib/rules";
import { setRuntimeBundle } from "@/lib/rules/runtime";
import {
  attrModFor,
  classAttackBonus,
  findHeroClass,
  allItems,
  findItem,
  initiativeForHero,
  resolveGameSystem,
  SAVE_LABELS,
  SAVE_ORDER,
  savesForClass,
  thac0ForClass,
  weaponCombatLine,
} from "@/lib/rules";
import { Panel } from "@/components/ui";
import { heroLoad } from "@/lib/heroes/load";
import { matchKey } from "@/lib/rules/foundry/names";

/**
 * Bloque de combate derivado (salvaciones, BA, armas) para ficha web.
 */
export function HeroCombatStats({
  hero,
  inventory,
  bundle,
}: {
  hero: Hero;
  inventory: HeroInventoryItem[];
  /** Bundle de BD; en cliente hidrata el runtime para no caer al seed. */
  bundle?: SystemBundle;
}) {
  const system = resolveGameSystem(hero.game_system);
  if (bundle) setRuntimeBundle(system, bundle);
  const cls = findHeroClass(system, hero.class);
  const sheet = (hero.sheet ?? {}) as {
    iniciativa?: string | number;
    initiative?: string | number;
  };
  const saves = savesForClass(cls, hero.level);
  const bab = classAttackBonus(cls, hero.level);
  const thac0 = thac0ForClass(cls, hero.level);
  const weapons = inventory.filter((i) => i.kind === "weapon");
  const catalogOf = (item: HeroInventoryItem) =>
    (item.catalog_id ? findItem(system, item.catalog_id) : undefined) ??
    allItems(system).find((c) => matchKey(c.name) === matchKey(item.name));
  const load = heroLoad(hero, inventory, catalogOf);

  return (
    <Panel title="Combate" icon="crossed-swords">
      <dl className="mb-4 flex flex-col gap-1 text-sm">
        <div className="stat-line">
          <dt>DG</dt>
          <dd>{cls?.hitDie ? `d${cls.hitDie}` : "—"}</dd>
        </div>
        <div className="stat-line">
          <dt>Movimiento</dt>
          <dd>{load.movement}</dd>
        </div>
        <div className="stat-line">
          <dt>Iniciativa</dt>
          <dd>{initiativeForHero(system, hero.attr_dex, sheet.iniciativa ?? sheet.initiative)}</dd>
        </div>
        <div className="stat-line">
          <dt>{system === "aventuras" ? "THAC0" : "Bono de ataque"}</dt>
          <dd>
            {system === "aventuras" ? thac0 : bab >= 0 ? `+${bab}` : bab}
            {system === "aventuras" && (
              <span className="text-muted-strong"> · BA {bab >= 0 ? `+${bab}` : bab}</span>
            )}
          </dd>
        </div>
        <div className="stat-line">
          <dt>Mod. FUE / DES</dt>
          <dd>
            {attrModFor(system, hero.attr_str) >= 0 ? "+" : ""}
            {attrModFor(system, hero.attr_str)} /{" "}
            {attrModFor(system, hero.attr_dex) >= 0 ? "+" : ""}
            {attrModFor(system, hero.attr_dex)}
          </dd>
        </div>
      </dl>

      <h3 className="label mb-2">Tiradas de salvación</h3>
      <dl className="mb-4 flex flex-col gap-1 text-sm">
        {SAVE_ORDER.map((key) => (
          <div key={key} className="stat-line">
            <dt>{SAVE_LABELS[key]}</dt>
            <dd>{saves[key]}</dd>
          </div>
        ))}
      </dl>

      <h3 className="label mb-2">Armas</h3>
      {weapons.length === 0 ? (
        <p className="text-sm text-muted-strong">Sin armas en el inventario.</p>
      ) : (
        <ul className="flex flex-col gap-2 text-sm">
          {weapons.map((w) => {
            const line = weaponCombatLine(system, hero, w);
            return (
              <li key={w.id} className="border border-stone-light bg-parchment px-3 py-2">
                <p className="font-semibold text-gold">{line.name}</p>
                <p className="text-bone">
                  Ataque {line.attack} · Daño {line.damage} · Alcance {line.range}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}

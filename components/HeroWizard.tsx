"use client";

import { useMemo, useState, useTransition } from "react";
import {
  attrMod,
  getBundle,
  parseDiceExpr,
  roll3d6RerollLow,
  roll4d6DropLowest,
  type CatalogItem,
  type GameSystemId,
  type Spell,
} from "@/lib/rules";
import { createHeroFull } from "@/app/jugador/actions";

type GroupOpt = { id: string; name: string };
type AttrKey = "str" | "dex" | "con" | "int" | "wis" | "cha";

const ATTRS: { key: AttrKey; label: string }[] = [
  { key: "str", label: "FUE" },
  { key: "dex", label: "DES" },
  { key: "con", label: "CON" },
  { key: "int", label: "INT" },
  { key: "wis", label: "SAB" },
  { key: "cha", label: "CAR" },
];

function emptyAttrs() {
  return { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 };
}

/** Asistente multipaso de creación según AME o Crónicas. */
export function HeroWizard({
  groups,
  defaultSystem = "aventuras",
  catalogsBySystem,
}: {
  groups: GroupOpt[];
  defaultSystem?: GameSystemId;
  /** Bundles precargados (BD o JSON) desde el servidor. */
  catalogsBySystem?: Partial<Record<GameSystemId, ReturnType<typeof getBundle>>>;
}) {
  const [step, setStep] = useState(0);
  const [system, setSystem] = useState<GameSystemId>(defaultSystem);
  const [spellPage, setSpellPage] = useState(0);
  const [method, setMethod] = useState<"3d6" | "4d6">("3d6");
  const [attrs, setAttrs] = useState(emptyAttrs);
  const [name, setName] = useState("");
  const [ancestry, setAncestry] = useState("");
  const [klass, setKlass] = useState("");
  const [alignment, setAlignment] = useState("");
  const [deity, setDeity] = useState("");
  const [groupId, setGroupId] = useState("");
  const [gold, setGold] = useState(0);
  const [cart, setCart] = useState<{ item: CatalogItem; qty: number }[]>([]);
  const [spellIds, setSpellIds] = useState<string[]>([]);
  const [spellQ, setSpellQ] = useState("");
  const [itemQ, setItemQ] = useState("");
  const [appearance, setAppearance] = useState("");
  const [backstory, setBackstory] = useState("");
  const [portrait, setPortrait] = useState("");
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);

  const bundle = useMemo(
    () => catalogsBySystem?.[system] ?? getBundle(system),
    [system, catalogsBySystem],
  );
  const classDef = bundle.classes.find((c) => c.id === klass || c.name === klass);
  const catalogs = bundle.catalogs;
  const shop = useMemo(() => {
    const all = [...catalogs.weapons, ...catalogs.armor, ...catalogs.gear];
    const q = itemQ.trim().toLowerCase();
    return q ? all.filter((i) => i.name.toLowerCase().includes(q) || i.id.includes(q)) : all;
  }, [catalogs, itemQ]);

  const classSpells = useMemo(() => {
    if (!klass || !classDef?.spellLists?.length) return [] as Spell[];
    if (1 < (classDef.spellcastingStartLevel ?? 1)) return [] as Spell[];
    const lists = classDef.spellLists;
    const list = catalogs.spells.filter((s) => {
      const lvl = Math.min(...lists.map((l) => s.levels?.[l] ?? (s.lists.includes(l) ? s.level : 99)));
      return lvl <= 1;
    });
    const q = spellQ.trim().toLowerCase();
    const filtered = q
      ? list.filter(
          (s) =>
            s.name.toLowerCase().includes(q) ||
            String(s.level).includes(q) ||
            s.lists.some((l) => l.toLowerCase().includes(q)) ||
            (s.description?.toLowerCase().includes(q) ?? false),
        )
      : list;
    return filtered.sort((a, b) => a.name.localeCompare(b.name, "es"));
  }, [klass, classDef, catalogs.spells, spellQ]);

  const SPELL_PAGE = 40;
  const spellPages = Math.max(1, Math.ceil(classSpells.length / SPELL_PAGE));
  const pagedSpells = classSpells.slice(spellPage * SPELL_PAGE, spellPage * SPELL_PAGE + SPELL_PAGE);

  const spent = cart.reduce((s, c) => s + (c.item.costGold ?? 0) * c.qty, 0);
  const remaining = Math.max(0, gold - spent);

  function rollAttrs() {
    const next = emptyAttrs();
    for (const a of ATTRS) {
      next[a.key] = method === "3d6" ? roll3d6RerollLow() : roll4d6DropLowest();
    }
    setAttrs(next);
  }

  function rollGold() {
    const dice = classDef?.startingGoldDice ?? "3d6x10";
    setGold(parseDiceExpr(dice));
  }

  function addItem(item: CatalogItem) {
    setCart((prev) => {
      const i = prev.findIndex((p) => p.item.id === item.id);
      if (i >= 0) {
        const copy = [...prev];
        copy[i] = { ...copy[i], qty: copy[i].qty + 1 };
        return copy;
      }
      return [...prev, { item, qty: 1 }];
    });
  }

  function toggleSpell(id: string) {
    setSpellIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function submit() {
    setErr(null);
    if (!name.trim()) {
      setErr("El héroe necesita un nombre.");
      return;
    }
    if (!klass) {
      setErr("Elige una clase.");
      return;
    }
    const hpDie = classDef?.hitDie ?? 6;
    const conBonus = attrMod(attrs.con);
    const hpMax = Math.max(1, hpDie + conBonus);
    const armor = cart.map((c) => c.item).filter((i) => i.kind === "armor" || i.kind === "shield");
    let ac: number | null = null;
    if (system === "aventuras") {
      const base = armor.find((a) => a.kind === "armor")?.acAme ?? 9;
      const shield = armor.filter((a) => a.kind === "shield").reduce((s, a) => s + (a.acAme ?? 0), 0);
      ac = base + shield - attrMod(attrs.dex);
    } else {
      const bonus =
        armor.reduce((s, a) => s + (a.acBonus ?? 0), 0) + Math.max(0, attrMod(attrs.dex));
      ac = bonus;
    }

    const fd = new FormData();
    fd.set("name", name.trim());
    fd.set("game_system", system);
    fd.set("ancestry", ancestry || (system === "aventuras" && classDef?.raceAsClass ? classDef.name : ""));
    fd.set("class", classDef?.name ?? klass);
    fd.set("alignment", alignment);
    fd.set("deity", deity);
    fd.set("group_id", groupId);
    fd.set("attr_str", String(attrs.str));
    fd.set("attr_dex", String(attrs.dex));
    fd.set("attr_con", String(attrs.con));
    fd.set("attr_int", String(attrs.int));
    fd.set("attr_wis", String(attrs.wis));
    fd.set("attr_cha", String(attrs.cha));
    fd.set("hp", String(hpMax));
    fd.set("hp_max", String(hpMax));
    fd.set("ac", ac == null ? "" : String(ac));
    fd.set("gold", String(remaining));
    fd.set("appearance", appearance);
    fd.set("backstory", backstory);
    fd.set("portrait_url", portrait);
    fd.set(
      "inventory_json",
      JSON.stringify(
        cart.map((c) => ({
          catalog_id: c.item.id,
          name: c.item.name,
          kind: c.item.kind,
          qty: c.qty,
          equipped: c.item.kind === "armor" || c.item.kind === "shield" || c.item.kind === "weapon",
          stats: {
            damage: c.item.damage,
            acBonus: c.item.acBonus,
            acAme: c.item.acAme,
            encumbrance: c.item.encumbrance,
          },
        })),
      ),
    );
    fd.set("spells_json", JSON.stringify(spellIds.map((id) => ({ catalog_id: id, prepared: true }))));
    fd.set(
      "sheet",
      JSON.stringify({
        hit_die: hpDie,
        roll_method: method,
        primaries: classDef?.primaries ?? [],
      }),
    );

    start(async () => {
      try {
        await createHeroFull(fd);
      } catch (e) {
        // redirect throws; only real errors
        if (e && typeof e === "object" && "digest" in e) throw e;
        setErr(e instanceof Error ? e.message : "No se pudo forjar el héroe.");
      }
    });
  }

  const steps = ["Sistema", "Atributos", "Clase", "Equipo", "Conjuros", "Trasfondo"];

  return (
    <div className="flex flex-col gap-6">
      <ol className="flex flex-wrap gap-2 text-sm">
        {steps.map((label, i) => (
          <li key={label}>
            <button
              type="button"
              className={`badge ${i === step ? "badge-gold" : "badge-ghost"}`}
              onClick={() => setStep(i)}
            >
              {i + 1}. {label}
            </button>
          </li>
        ))}
      </ol>

      {err && <p className="dialog-box err text-sm">{err}</p>}

      {step === 0 && (
        <div className="flex flex-col gap-4">
          <p className="text-bone">Elige el reglamento con el que forjarás la ficha.</p>
          <label className="field">
            <span>Sistema</span>
            <select className="input" value={system} onChange={(e) => setSystem(e.target.value as GameSystemId)}>
              <option value="aventuras">Aventuras en la Marca del Este (Caja Roja)</option>
              <option value="cronicas">Crónicas de la Marca del Este</option>
            </select>
          </label>
          <p className="text-sm text-muted-strong">{bundle.label}: {bundle.catalogs.spells.length} conjuros en grimoire, {bundle.catalogs.weapons.length} armas.</p>
        </div>
      )}

      {step === 1 && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-3">
            <label className="field">
              <span>Método</span>
              <select className="input" value={method} onChange={(e) => setMethod(e.target.value as "3d6" | "4d6")}>
                <option value="3d6">3d6 (reroll ≤5)</option>
                <option value="4d6">4d6 descartando el menor</option>
              </select>
            </label>
            <button type="button" className="btn self-end" onClick={rollAttrs}>Tirar atributos</button>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6">
            {ATTRS.map((a) => (
              <label key={a.key} className="field">
                <span>{a.label} ({attrMod(attrs[a.key]) >= 0 ? "+" : ""}{attrMod(attrs[a.key])})</span>
                <input
                  className="input"
                  type="number"
                  min={3}
                  max={25}
                  value={attrs[a.key]}
                  onChange={(e) => setAttrs({ ...attrs, [a.key]: Number(e.target.value) })}
                />
              </label>
            ))}
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="grid gap-4 md:grid-cols-2">
          <label className="field md:col-span-2">
            <span>Nombre</span>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} />
          </label>
          {system === "cronicas" && (
            <label className="field">
              <span>Especie</span>
              <select className="input" value={ancestry} onChange={(e) => setAncestry(e.target.value)}>
                <option value="">— Elige —</option>
                {bundle.species.map((s) => (
                  <option key={s.id} value={s.name}>{s.name}</option>
                ))}
              </select>
            </label>
          )}
          <label className="field">
            <span>Clase</span>
            <select
              className="input"
              value={klass}
              onChange={(e) => {
                setKlass(e.target.value);
                setSpellIds([]);
                setGold(0);
              }}
            >
              <option value="">— Elige —</option>
              {bundle.classes.map((c) => (
                <option key={c.id} value={c.id}>{c.name}{c.raceAsClass ? " (raza-clase)" : ""}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Alineamiento</span>
            <select className="input" value={alignment} onChange={(e) => setAlignment(e.target.value)}>
              <option value="">— Elige —</option>
              {bundle.alignments.map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>
          </label>
          {system === "cronicas" && (
            <label className="field">
              <span>Deidad</span>
              <input className="input" value={deity} onChange={(e) => setDeity(e.target.value)} />
            </label>
          )}
          <label className="field md:col-span-2">
            <span>Compañía</span>
            <select className="input" value={groupId} onChange={(e) => setGroupId(e.target.value)}>
              <option value="">— Errante —</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>{g.name}</option>
              ))}
            </select>
          </label>
        </div>
      )}

      {step === 3 && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-end gap-3">
            <button type="button" className="btn" onClick={rollGold} disabled={!klass}>
              Tirar dinero inicial ({classDef?.startingGoldDice ?? "—"})
            </button>
            <p className="text-bone">Bolsa: <span className="text-gold">{gold}</span> mo · Gastado {spent} · Quedan <span className="text-gold">{remaining}</span></p>
          </div>
          <label className="field">
            <span>Buscar en catálogo</span>
            <input className="input" value={itemQ} onChange={(e) => setItemQ(e.target.value)} placeholder="espada, cuero, antorcha…" />
          </label>
          <div className="max-h-72 overflow-auto border border-stone-light p-2">
            {shop.slice(0, 80).map((item) => (
              <div key={item.id} className="catalog-row flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-heading text-gold">{item.name}</p>
                  <p className="text-sm text-muted-strong">
                    {item.kind} · {item.costGold ?? 0} mo
                    {item.damage ? ` · ${item.damage}` : ""}
                    {item.acBonus != null ? ` · CA +${item.acBonus}` : ""}
                    {item.acAme != null ? ` · CA ${item.acAme}` : ""}
                  </p>
                </div>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => addItem(item)}>Añadir</button>
              </div>
            ))}
          </div>
          {cart.length > 0 && (
            <ul className="rows">
              {cart.map((c) => (
                <li key={c.item.id} className="flex justify-between gap-2">
                  <span>{c.qty}× {c.item.name}</span>
                  <button type="button" className="text-sm text-blood-bright" onClick={() => setCart((p) => p.filter((x) => x.item.id !== c.item.id))}>Quitar</button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {step === 4 && (
        <div className="flex flex-col gap-4">
          {!classDef?.spellLists?.length ? (
            <p className="text-muted-strong">Esta clase no prepara conjuros al forjar.</p>
          ) : (
            <>
              <p className="text-bone">
                Grimoire completo de nivel 1 ({classSpells.length} coincidencias). Busca por nombre, lista o texto.
              </p>
              <label className="field">
                <span>Buscar en todo el grimoire</span>
                <input
                  className="input"
                  value={spellQ}
                  onChange={(e) => {
                    setSpellQ(e.target.value);
                    setSpellPage(0);
                  }}
                  placeholder="luz, mago, curar…"
                />
              </label>
              <div className="max-h-96 overflow-auto border border-stone-light p-2">
                {pagedSpells.map((s) => (
                  <label key={s.id} className="catalog-row flex cursor-pointer items-start gap-3">
                    <input className="check mt-1" type="checkbox" checked={spellIds.includes(s.id)} onChange={() => toggleSpell(s.id)} />
                    <span>
                      <span className="font-heading text-mana">{s.name}</span>
                      <span className="text-sm text-muted-strong"> · nv {s.level} · {s.lists.join(", ")}</span>
                      {(s.range || s.duration) && (
                        <span className="block text-xs text-muted">
                          {[s.range, s.duration].filter(Boolean).join(" · ")}
                        </span>
                      )}
                      <p className="mt-1 text-sm text-bone line-clamp-3">{s.description}</p>
                    </span>
                  </label>
                ))}
                {pagedSpells.length === 0 && <p className="text-sm text-muted">Sin coincidencias.</p>}
              </div>
              {spellPages > 1 && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    disabled={spellPage === 0}
                    onClick={() => setSpellPage((p) => Math.max(0, p - 1))}
                  >
                    Anterior
                  </button>
                  <span className="text-sm text-muted">
                    {spellPage + 1} / {spellPages}
                  </span>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    disabled={spellPage >= spellPages - 1}
                    onClick={() => setSpellPage((p) => Math.min(spellPages - 1, p + 1))}
                  >
                    Siguiente
                  </button>
                </div>
              )}
              <p className="text-sm text-muted-strong">{spellIds.length} seleccionados. Podrás ampliar el grimorio en la ficha.</p>
            </>
          )}
        </div>
      )}

      {step === 5 && (
        <div className="grid gap-4">
          <label className="field">
            <span>Apariencia</span>
            <textarea className="input" rows={3} value={appearance} onChange={(e) => setAppearance(e.target.value)} />
          </label>
          <label className="field">
            <span>Trasfondo</span>
            <textarea className="input" rows={5} value={backstory} onChange={(e) => setBackstory(e.target.value)} />
          </label>
          <label className="field">
            <span>URL del retrato</span>
            <input className="input" type="url" value={portrait} onChange={(e) => setPortrait(e.target.value)} />
          </label>
        </div>
      )}

      <div className="flex flex-wrap justify-between gap-3">
        <button type="button" className="btn btn-ghost" disabled={step === 0} onClick={() => setStep((s) => Math.max(0, s - 1))}>
          Atrás
        </button>
        {step < steps.length - 1 ? (
          <button type="button" className="btn" onClick={() => setStep((s) => Math.min(steps.length - 1, s + 1))}>
            Siguiente
          </button>
        ) : (
          <button type="button" className="btn btn-mana" disabled={pending} onClick={submit}>
            {pending ? "Forjando…" : "Forjar héroe"}
          </button>
        )}
      </div>
    </div>
  );
}

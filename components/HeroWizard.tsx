"use client";

import { useMemo, useState, useTransition } from "react";
import {
  attrModFor,
  canUseItem,
  getBundle,
  parseDiceExpr,
  roll3d6RerollLow,
  roll4d6DropLowest,
  type CatalogItem,
  type ClassDef,
  type GameSystemId,
  type Spell,
} from "@/lib/rules";
import { createHeroFull } from "@/app/jugador/actions";
import { SystemSeal } from "@/components/SystemSeal";

type GroupOpt = { id: string; name: string };
type AttrKey = "str" | "dex" | "con" | "int" | "wis" | "cha";
type Attrs = Record<AttrKey, number>;

const ATTRS: { key: AttrKey; label: string }[] = [
  { key: "str", label: "FUE" },
  { key: "dex", label: "DES" },
  { key: "con", label: "CON" },
  { key: "int", label: "INT" },
  { key: "wis", label: "SAB" },
  { key: "cha", label: "CAR" },
];

const STEPS = ["Sistema", "Atributos", "Identidad", "Equipo", "Conjuros", "Revisión"] as const;

function emptyAttrs(): Attrs {
  return { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 };
}

/** Lista de rasgos / habilidades en el asistente. */
function TraitList({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <div className="mt-2">
      <p className="label mb-1">{title}</p>
      <ul className="list-disc space-y-1 pl-5 text-sm text-bone">
        {items.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
    </div>
  );
}

function meetsMins(attrs: Attrs, cls?: ClassDef): boolean {
  if (!cls?.minAttrs) return true;
  return (Object.entries(cls.minAttrs) as [AttrKey, number | undefined][]).every(
    ([k, min]) => min == null || attrs[k] >= min,
  );
}

function estimateAc(
  system: GameSystemId,
  attrs: Attrs,
  cart: { item: CatalogItem }[],
): number | null {
  const armor = cart.map((c) => c.item).filter((i) => i.kind === "armor" || i.kind === "shield");
  if (system === "aventuras") {
    const base = armor.find((a) => a.kind === "armor")?.acAme ?? 9;
    const shield = armor.filter((a) => a.kind === "shield").reduce((s, a) => s + (a.acAme ?? 0), 0);
    return base + shield - attrModFor(system, attrs.dex);
  }
  return armor.reduce((s, a) => s + (a.acBonus ?? 0), 0) + Math.max(0, attrModFor(system, attrs.dex));
}

/** Asistente multipaso de creación según AME o Crónicas. */
export function HeroWizard({
  groups,
  defaultSystem = "aventuras",
  catalogsBySystem,
}: {
  groups: GroupOpt[];
  defaultSystem?: GameSystemId;
  catalogsBySystem?: Partial<Record<GameSystemId, ReturnType<typeof getBundle>>>;
}) {
  const [step, setStep] = useState(0);
  const [system, setSystem] = useState<GameSystemId>(defaultSystem);
  const [spellPage, setSpellPage] = useState(0);
  const [method, setMethod] = useState<"3d6" | "4d6">("3d6");
  const [attrs, setAttrs] = useState(emptyAttrs);
  /** Tirada única; se reasigna a FUE…CAR sin relanzar ni editar a mano. */
  const [rolledPool, setRolledPool] = useState<number[] | null>(null);
  const [rolled, setRolled] = useState(false);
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
  const [gearTab, setGearTab] = useState<"weapon" | "armor" | "gear">("weapon");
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
  const speciesDef = bundle.species.find((s) => s.name === ancestry || s.id === ancestry);

  const shop = useMemo(() => {
    const pool =
      gearTab === "weapon"
        ? catalogs.weapons
        : gearTab === "armor"
          ? catalogs.armor
          : catalogs.gear;
    const q = itemQ.trim().toLowerCase();
    return q ? pool.filter((i) => i.name.toLowerCase().includes(q) || i.id.includes(q)) : pool;
  }, [catalogs, itemQ, gearTab]);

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
  const acEst = estimateAc(system, attrs, cart);
  const hpEst = Math.max(1, (classDef?.hitDie ?? 6) + attrModFor(system, attrs.con));

  function mod(k: AttrKey) {
    return attrModFor(system, attrs[k]);
  }

  function rollAttrs() {
    const pool = ATTRS.map(() => (method === "3d6" ? roll3d6RerollLow() : roll4d6DropLowest()));
    setRolledPool(pool);
    const next = emptyAttrs();
    ATTRS.forEach((a, i) => {
      next[a.key] = pool[i]!;
    });
    setAttrs(next);
    setRolled(true);
  }

  /** Intercambia el valor de un atributo con otro del pool (misma tirada). */
  function assignAttr(key: AttrKey, value: number) {
    if (!rolledPool) return;
    const current = attrs[key];
    if (current === value) return;
    const donor = ATTRS.find((a) => a.key !== key && attrs[a.key] === value);
    if (!donor) return;
    const next = { ...attrs, [key]: value, [donor.key]: current };
    setAttrs(next);
    if (classDef) {
      setCart((prev) => prev.filter((row) => canUseItem(row.item, classDef, next).ok));
    }
  }

  function rollGold() {
    const dice = classDef?.startingGoldDice ?? "3d6x10";
    setGold(parseDiceExpr(dice));
  }

  function addItem(item: CatalogItem) {
    const check = canUseItem(item, classDef, attrs);
    if (!check.ok) {
      setErr(check.reason);
      return;
    }
    setErr(null);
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

  function validateStep(i: number): string | null {
    if (i === 0) return null;
    if (i === 1 && !rolled) return "Tira los atributos antes de seguir.";
    if (i >= 2) {
      if (!name.trim()) return "El héroe necesita un nombre.";
      if (!klass) return "Elige una clase.";
      if (system === "cronicas" && !ancestry) return "Elige una especie.";
      if (classDef && !meetsMins(attrs, classDef)) return "Los atributos no cumplen los requisitos de la clase.";
    }
    if (i >= 3 && gold <= 0 && classDef) return "Tira el dinero inicial antes de comprar equipo.";
    if (i >= 3) {
      if (spent > gold) return "Has gastado más oro del disponible.";
      for (const c of cart) {
        const check = canUseItem(c.item, classDef, attrs);
        if (!check.ok) return `${c.item.name}: ${check.reason}`;
      }
    }
    return null;
  }

  function goNext() {
    const msg = validateStep(step);
    if (msg) {
      setErr(msg);
      return;
    }
    setErr(null);
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
  }

  function goTo(i: number) {
    if (i > step) {
      for (let s = 0; s < i; s++) {
        const msg = validateStep(s);
        if (msg) {
          setErr(msg);
          setStep(s);
          return;
        }
      }
    }
    setErr(null);
    setStep(i);
  }

  function submit() {
    setErr(null);
    const msg = validateStep(2);
    if (msg) {
      setErr(msg);
      return;
    }
    if (!classDef) {
      setErr("Elige una clase.");
      return;
    }

    const fd = new FormData();
    fd.set("name", name.trim());
    fd.set("game_system", system);
    fd.set("ancestry", ancestry || (system === "aventuras" && classDef.raceAsClass ? classDef.name : ""));
    fd.set("class", classDef.name);
    fd.set("alignment", alignment);
    fd.set("deity", deity);
    fd.set("group_id", groupId);
    fd.set("attr_str", String(attrs.str));
    fd.set("attr_dex", String(attrs.dex));
    fd.set("attr_con", String(attrs.con));
    fd.set("attr_int", String(attrs.int));
    fd.set("attr_wis", String(attrs.wis));
    fd.set("attr_cha", String(attrs.cha));
    fd.set("hp", String(hpEst));
    fd.set("hp_max", String(hpEst));
    fd.set("ac", acEst == null ? "" : String(acEst));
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
        hit_die: classDef.hitDie,
        roll_method: method,
        primaries: classDef.primaries ?? [],
        class_features: classDef.features ?? [],
        class_weapons: classDef.weapons ?? [],
        class_armor: classDef.armor ?? [],
        species_traits: speciesDef?.traits ?? [],
        species_skill_notes: speciesDef?.skillNotes ?? [],
        species_languages: speciesDef?.languages ?? [],
      }),
    );

    start(async () => {
      try {
        await createHeroFull(fd);
      } catch (e) {
        if (e && typeof e === "object" && "digest" in e) throw e;
        setErr(e instanceof Error ? e.message : "No se pudo forjar el héroe.");
      }
    });
  }

  const preview = (
    <aside className="panel sticky top-4 hidden lg:block">
      <h3 className="panel-title !mx-0 !mt-0">Borrador</h3>
      <p className="font-heading text-xl text-gold-bright">{name || "Sin nombre"}</p>
      <p className="mt-1 text-sm text-muted">
        <SystemSeal system={system} />
        {classDef ? ` · ${classDef.name}` : ""}
        {ancestry ? ` · ${ancestry}` : ""}
      </p>
      <dl className="mt-3 grid grid-cols-3 gap-2 text-center text-sm">
        {ATTRS.map((a) => (
          <div key={a.key} className={`rounded-none border border-stone-light p-1 ${classDef?.primaries?.includes(a.key) ? "border-gold" : ""}`}>
            <dt className="text-muted">{a.label}</dt>
            <dd>
              {attrs[a.key]}{" "}
              <span className="text-muted">
                ({mod(a.key) >= 0 ? "+" : ""}
                {mod(a.key)})
              </span>
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-sm">
        PG {hpEst} · CA {acEst ?? "—"} · {remaining} mo
      </p>
      <p className="text-sm text-muted">{cart.length} objetos · {spellIds.length} conjuros</p>
    </aside>
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_16rem]">
      <div className="flex flex-col gap-6">
        <ol className="flex flex-wrap gap-2" aria-label="Pasos del asistente">
          {STEPS.map((label, i) => (
            <li key={label}>
              <button
                type="button"
                className={`badge ${i === step ? "badge-gold" : i < step ? "badge-venom" : "badge-ghost"}`}
                onClick={() => goTo(i)}
              >
                {i + 1}. {label}
              </button>
            </li>
          ))}
        </ol>

        {err && <p className="dialog-box err text-sm">{err}</p>}

        {step === 0 && (
          <div className="grid gap-4 md:grid-cols-2">
            {(
              [
                {
                  id: "aventuras" as const,
                  title: "Aventuras (Caja Roja)",
                  blurb: "Raza-como-clase, CA descendente, grimoire clásico OSR.",
                },
                {
                  id: "cronicas" as const,
                  title: "Crónicas de la Marca",
                  blurb: "Especie + clase, CA aditiva, valor de estorbo y listas propias.",
                },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`panel text-left transition ${system === opt.id ? "ring-2 ring-gold" : ""}`}
                onClick={() => {
                  setSystem(opt.id);
                  setKlass("");
                  setAncestry("");
                  setSpellIds([]);
                  setCart([]);
                  setGold(0);
                }}
              >
                <SystemSeal system={opt.id} />
                <p className="mt-2 font-heading text-xl text-gold-bright">{opt.title}</p>
                <p className="mt-2 text-sm text-muted">{opt.blurb}</p>
                <p className="mt-3 text-xs text-muted-strong">
                  {(catalogsBySystem?.[opt.id] ?? getBundle(opt.id)).catalogs.spells.length} conjuros ·{" "}
                  {(catalogsBySystem?.[opt.id] ?? getBundle(opt.id)).catalogs.weapons.length} armas
                </p>
              </button>
            ))}
          </div>
        )}

        {step === 1 && (
          <div className="flex flex-col gap-4">
            {!rolled ? (
              <div className="flex flex-wrap gap-3">
                <label className="field">
                  <span>Método</span>
                  <select className="input" value={method} onChange={(e) => setMethod(e.target.value as "3d6" | "4d6")}>
                    <option value="3d6">3d6 (reroll ≤5)</option>
                    <option value="4d6">4d6 descartando el menor</option>
                  </select>
                </label>
                <button type="button" className="btn self-end" onClick={rollAttrs}>
                  Tirar atributos
                </button>
              </div>
            ) : (
              <p className="text-sm text-muted">
                Tirada fija ({method}). Asigna cada valor a un atributo; no se puede relanzar ni editar a mano.
              </p>
            )}
            {rolledPool && (
              <p className="text-sm text-bone">
                Pool: {rolledPool.slice().sort((a, b) => b - a).join(" · ")}
              </p>
            )}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6">
              {ATTRS.map((a) => (
                <label key={a.key} className="field">
                  <span>
                    {a.label} ({mod(a.key) >= 0 ? "+" : ""}
                    {mod(a.key)})
                  </span>
                  {rolled && rolledPool ? (
                    <select
                      className="input"
                      value={attrs[a.key]}
                      onChange={(e) => assignAttr(a.key, Number(e.target.value))}
                    >
                      {ATTRS.map((other) => {
                        const v = attrs[other.key];
                        return (
                          <option key={`${a.key}-${other.key}-${v}`} value={v}>
                            {v}
                            {other.key !== a.key ? ` (← ${other.label})` : ""}
                          </option>
                        );
                      })}
                    </select>
                  ) : (
                    <input className="input" type="number" value={attrs[a.key]} disabled readOnly />
                  )}
                </label>
              ))}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="flex flex-col gap-5">
            <label className="field">
              <span>Nombre</span>
              <input className="input" value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} />
            </label>

            {system === "cronicas" && (
              <div>
                <p className="label mb-2">Especie</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {bundle.species.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      className={`border border-stone-light p-3 text-left ${ancestry === s.name ? "border-gold bg-black/40" : ""}`}
                      onClick={() => setAncestry(s.name)}
                    >
                      <p className="font-heading text-gold">{s.name}</p>
                      {s.modifiers && Object.keys(s.modifiers).length > 0 && (
                        <p className="text-xs text-muted">
                          {Object.entries(s.modifiers)
                            .map(([k, v]) => `${k.toUpperCase()} ${v! >= 0 ? "+" : ""}${v}`)
                            .join(" · ")}
                        </p>
                      )}
                      <p className="text-xs text-muted">
                        {[s.size, s.movement != null ? `${s.movement} m` : null].filter(Boolean).join(" · ")}
                      </p>
                      {(s.traits?.[0] || s.notes) && (
                        <p className="mt-1 line-clamp-2 text-xs text-muted-strong">{s.traits?.[0] ?? s.notes}</p>
                      )}
                    </button>
                  ))}
                </div>
                {speciesDef && (
                  <div className="mt-3 border border-gold-dark/50 bg-black/30 p-3">
                    <p className="font-heading text-gold-bright">Rasgos de {speciesDef.name}</p>
                    {speciesDef.notes && <p className="mt-1 text-sm text-bone">{speciesDef.notes}</p>}
                    <TraitList title="Rasgos" items={speciesDef.traits ?? []} />
                    <TraitList title="Bonificadores de habilidad" items={speciesDef.skillNotes ?? []} />
                    {speciesDef.languages?.length ? (
                      <p className="mt-2 text-sm text-muted">
                        Idiomas: {speciesDef.languages.join(", ")}
                      </p>
                    ) : null}
                    {speciesDef.favoredClasses && (
                      <p className="mt-1 text-sm text-muted">
                        Clases predilectas:{" "}
                        {speciesDef.favoredClasses === "todas"
                          ? "todas"
                          : speciesDef.favoredClasses.join(", ")}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            <div>
              <p className="label mb-2">Clase</p>
              <div className="grid max-h-80 gap-2 overflow-auto sm:grid-cols-2">
                {bundle.classes.map((c) => {
                  const ok = meetsMins(attrs, c);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      disabled={!ok}
                      className={`border border-stone-light p-3 text-left disabled:opacity-40 ${klass === c.id ? "border-gold bg-black/40" : ""}`}
                      onClick={() => {
                        setKlass(c.id);
                        setSpellIds([]);
                        setGold(0);
                        // Quita del carrito lo que la nueva clase no puede usar
                        setCart((prev) =>
                          prev.filter((row) => canUseItem(row.item, c, attrs).ok),
                        );
                        if (system === "aventuras" && c.raceAsClass) setAncestry(c.name);
                      }}
                    >
                      <p className="font-heading text-gold">
                        {c.name}
                        {c.raceAsClass ? " (raza-clase)" : ""}
                      </p>
                      <p className="text-xs text-muted">
                        DG d{c.hitDie}
                        {c.primaries?.length ? ` · Primarias: ${c.primaries.join(", ").toUpperCase()}` : ""}
                        {c.minAttrs
                          ? ` · Req: ${Object.entries(c.minAttrs)
                              .map(([k, v]) => `${k.toUpperCase()} ${v}`)
                              .join(", ")}`
                          : ""}
                      </p>
                      {c.features?.[0] && (
                        <p className="mt-1 line-clamp-2 text-xs text-muted-strong">{c.features[0]}</p>
                      )}
                      {!ok && <p className="mt-1 text-xs t-red">No cumples requisitos</p>}
                    </button>
                  );
                })}
              </div>
              {classDef && (
                <div className="mt-3 border border-gold-dark/50 bg-black/30 p-3">
                  <p className="font-heading text-gold-bright">Habilidades de {classDef.name}</p>
                  {classDef.notes && <p className="mt-1 text-sm text-bone">{classDef.notes}</p>}
                  <TraitList title="Rasgos y poderes" items={classDef.features ?? []} />
                  {classDef.weapons?.length ? (
                    <p className="mt-2 text-sm text-muted">Armas: {classDef.weapons.join("; ")}</p>
                  ) : null}
                  {classDef.armor?.length ? (
                    <p className="mt-1 text-sm text-muted">Armadura: {classDef.armor.join("; ")}</p>
                  ) : null}
                  {classDef.spellLists?.length ? (
                    <p className="mt-1 text-sm text-muted">
                      Conjuros: {classDef.spellLists.join(", ")}
                      {classDef.spellcastingStartLevel && classDef.spellcastingStartLevel > 1
                        ? ` (desde nv ${classDef.spellcastingStartLevel})`
                        : ""}
                    </p>
                  ) : null}
                  {classDef.alignments?.length ? (
                    <p className="mt-1 text-sm text-muted">Alineamientos: {classDef.alignments.join(", ")}</p>
                  ) : null}
                  {classDef.maxLevel != null && (
                    <p className="mt-1 text-sm text-muted">Nivel máximo: {classDef.maxLevel}</p>
                  )}
                </div>
              )}
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <label className="field">
                <span>Alineamiento</span>
                <select className="input" value={alignment} onChange={(e) => setAlignment(e.target.value)}>
                  <option value="">— Elige —</option>
                  {bundle.alignments.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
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
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field md:col-span-2">
                <span>Apariencia</span>
                <textarea className="input" rows={2} value={appearance} onChange={(e) => setAppearance(e.target.value)} />
              </label>
              <label className="field md:col-span-2">
                <span>Trasfondo</span>
                <textarea className="input" rows={3} value={backstory} onChange={(e) => setBackstory(e.target.value)} />
              </label>
              <label className="field md:col-span-2">
                <span>URL del retrato</span>
                <input className="input" type="url" value={portrait} onChange={(e) => setPortrait(e.target.value)} />
              </label>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-end gap-3">
              <button type="button" className="btn" onClick={rollGold} disabled={!klass}>
                Tirar dinero ({classDef?.startingGoldDice ?? "—"})
              </button>
              <p className="text-bone">
                Bolsa: <span className="text-gold">{gold}</span> mo · Gastado {spent} · Quedan{" "}
                <span className="text-gold">{remaining}</span>
              </p>
            </div>
            <div className="h-2 w-full bg-black">
              <div
                className="h-full bg-gold"
                style={{ width: `${gold > 0 ? Math.min(100, (spent / gold) * 100) : 0}%` }}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["weapon", "Armas"],
                  ["armor", "Armaduras"],
                  ["gear", "Pertrechos"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={`btn btn-sm ${gearTab === id ? "btn-blood" : "btn-ghost"}`}
                  onClick={() => setGearTab(id)}
                >
                  {label}
                </button>
              ))}
            </div>
            <label className="field">
              <span>Buscar</span>
              <input className="input" value={itemQ} onChange={(e) => setItemQ(e.target.value)} placeholder="espada, cuero…" />
            </label>
            <div className="max-h-72 overflow-auto border border-stone-light p-2">
              {shop.slice(0, 80).map((item) => {
                const use = canUseItem(item, classDef, attrs);
                return (
                  <div key={item.id} className="catalog-row flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className={`font-heading ${use.ok ? "text-gold" : "text-muted"}`}>{item.name}</p>
                      <p className="text-sm text-muted-strong">
                        {item.costGold ?? 0} mo
                        {item.damage ? ` · ${item.damage}` : ""}
                        {item.acBonus != null ? ` · CA +${item.acBonus}` : ""}
                        {item.acAme != null ? ` · CA ${item.acAme}` : ""}
                      </p>
                      {!use.ok && <p className="text-xs t-red">{use.reason}</p>}
                    </div>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      disabled={!use.ok || (item.costGold ?? 0) > remaining}
                      onClick={() => addItem(item)}
                    >
                      Añadir
                    </button>
                  </div>
                );
              })}
            </div>
            {cart.length > 0 && (
              <ul className="rows">
                {cart.map((c) => (
                  <li key={c.item.id} className="flex justify-between gap-2">
                    <span>
                      {c.qty}× {c.item.name}
                    </span>
                    <button
                      type="button"
                      className="text-sm text-blood-bright"
                      onClick={() => setCart((p) => p.filter((x) => x.item.id !== c.item.id))}
                    >
                      Quitar
                    </button>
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
            ) : 1 < (classDef.spellcastingStartLevel ?? 1) ? (
              <p className="text-muted-strong">
                {classDef.name} gana conjuros a partir del nivel {classDef.spellcastingStartLevel}. Puedes continuar sin
                grimorio.
              </p>
            ) : (
              <>
                <p className="text-bone">Grimoire de nivel 1 ({classSpells.length} coincidencias).</p>
                <label className="field">
                  <span>Buscar</span>
                  <input
                    className="input"
                    value={spellQ}
                    onChange={(e) => {
                      setSpellQ(e.target.value);
                      setSpellPage(0);
                    }}
                    placeholder="luz, mago…"
                  />
                </label>
                <div className="max-h-96 overflow-auto border border-stone-light p-2">
                  {pagedSpells.map((s) => (
                    <label key={s.id} className="catalog-row flex cursor-pointer items-start gap-3">
                      <input
                        className="check mt-1"
                        type="checkbox"
                        checked={spellIds.includes(s.id)}
                        onChange={() => toggleSpell(s.id)}
                      />
                      <span>
                        <span className="font-heading text-mana">{s.name}</span>
                        <span className="text-sm text-muted-strong">
                          {" "}
                          · nv {s.level} · {s.lists.join(", ")}
                        </span>
                        <p className="mt-1 line-clamp-3 text-sm text-bone">{s.description}</p>
                      </span>
                    </label>
                  ))}
                </div>
                {spellPages > 1 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      disabled={spellPage === 0}
                      onClick={() => setSpellPage((p) => p - 1)}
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
                      onClick={() => setSpellPage((p) => p + 1)}
                    >
                      Siguiente
                    </button>
                  </div>
                )}
                <p className="text-sm text-muted-strong">{spellIds.length} seleccionados.</p>
              </>
            )}
          </div>
        )}

        {step === 5 && (
          <article className="parchment">
            <h2 className="!mt-0">{name || "Sin nombre"}</h2>
            <p className="mb-4 text-[#6b5328]">
              {[ancestry, classDef?.name, alignment].filter(Boolean).join(" · ")} · {system === "cronicas" ? "Crónicas" : "Aventuras"}
            </p>
            <p>
              PG {hpEst} · CA {acEst ?? "—"} · Oro {remaining} mo
            </p>
            <p className="mt-2">
              {ATTRS.map((a) => `${a.label} ${attrs[a.key]}`).join(" · ")}
            </p>
            {cart.length > 0 && (
              <p className="mt-3">
                Equipo: {cart.map((c) => `${c.qty}× ${c.item.name}`).join(", ")}
              </p>
            )}
            {spellIds.length > 0 && (
              <p className="mt-2">
                Conjuros:{" "}
                {spellIds
                  .map((id) => catalogs.spells.find((s) => s.id === id)?.name ?? id)
                  .join(", ")}
              </p>
            )}
            {classDef?.features?.length ? (
              <>
                <h3>Rasgos de clase</h3>
                <ul>
                  {classDef.features.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
              </>
            ) : null}
            {speciesDef && (speciesDef.traits?.length || speciesDef.skillNotes?.length) ? (
              <>
                <h3>Rasgos de especie</h3>
                <ul>
                  {[...(speciesDef.traits ?? []), ...(speciesDef.skillNotes ?? [])].map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
              </>
            ) : null}
            {appearance && <p className="mt-3 italic">{appearance}</p>}
            {backstory && <p className="mt-2">{backstory}</p>}
          </article>
        )}

        <div className="flex flex-wrap justify-between gap-3">
          <button type="button" className="btn btn-ghost" disabled={step === 0} onClick={() => setStep((s) => Math.max(0, s - 1))}>
            Atrás
          </button>
          {step < STEPS.length - 1 ? (
            <button type="button" className="btn" onClick={goNext}>
              Siguiente
            </button>
          ) : (
            <button type="button" className="btn btn-mana" disabled={pending} onClick={submit}>
              {pending ? "Forjando…" : "Forjar héroe"}
            </button>
          )}
        </div>
      </div>
      {preview}
    </div>
  );
}

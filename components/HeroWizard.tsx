"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import {
  attrModFor,
  canUseItem,
  findItem,
  getBundle,
  parseDiceExpr,
  roll3d6RerollLow,
  roll4d6DropLowest,
  systemLabel,
  type CatalogItem,
  type ClassDef,
  type GameSystemId,
  type Spell,
} from "@/lib/rules";
import { parseFeatureLine } from "@/lib/rules/feature-text";
import { createHeroFull } from "@/app/jugador/actions";
import { ItemRuleCard, SpellRuleCard } from "@/components/RuleCard";
import { TraitGrid } from "@/components/TraitGrid";
import { SystemSeal } from "@/components/SystemSeal";
import { ImageStudio } from "@/components/ImageStudio";
import { buildStartingHeroStats } from "@/lib/leagues/starting-build";
import type { LeagueEquipmentPack } from "@/lib/types";

type GroupOpt = { id: string; name: string };
type AttrKey = "str" | "dex" | "con" | "int" | "wis" | "cha";
type Attrs = Record<AttrKey, number>;

/** Contexto de liga al forjar con ?liga=slug. */
export type LeagueForgeContext = {
  id: string;
  slug: string;
  name: string;
  game_system: GameSystemId;
  starting_level: number;
  max_level: number | null;
  allowed_class_ids: string[] | null;
  allowed_species_ids: string[] | null;
  allowed_alignments: string[] | null;
  attr_methods: string[];
  equipment_mode: "free" | "packs";
  hero_creation_guidelines: string | null;
};

const ATTRS: { key: AttrKey; label: string }[] = [
  { key: "str", label: "FUE" },
  { key: "dex", label: "DES" },
  { key: "con", label: "CON" },
  { key: "int", label: "INT" },
  { key: "wis", label: "SAB" },
  { key: "cha", label: "CAR" },
];

const STEPS = ["Reglamento", "Atributos", "Identidad", "Equipo", "Conjuros", "Revisión"] as const;

function foldId(s: string): string {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

/** ¿id/nombre está en la lista permitida de la liga? null = todas. */
function isAllowed(allowed: string[] | null | undefined, id: string, name: string): boolean {
  if (!allowed?.length) return true;
  const cand = [foldId(id), foldId(name)];
  return allowed.some((a) => {
    const fa = foldId(a);
    return cand.some((c) => c === fa || c.includes(fa) || fa.includes(c));
  });
}

/** Convierte ítems de pack a filas de carrito del asistente. */
function packItemsToCart(pack: LeagueEquipmentPack, system: GameSystemId): { item: CatalogItem; qty: number }[] {
  return (pack.items ?? []).map((pi) => {
    const fromCat = pi.catalog_id ? findItem(system, pi.catalog_id) : undefined;
    const item: CatalogItem =
      fromCat ??
      ({
        id: pi.catalog_id || `pack-${foldId(pi.name)}`,
        name: pi.name,
        kind: (pi.kind as CatalogItem["kind"]) || "gear",
        costGold: 0,
      } as CatalogItem);
    return { item, qty: Math.max(1, pi.qty ?? 1) };
  });
}

function emptyAttrs(): Attrs {
  return { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 };
}

/** Lista de rasgos / habilidades en el asistente (tarjetas tipo Foundry). */
function TraitList({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="mt-3">
      <TraitGrid
        groups={[
          {
            label: title,
            items: items.map((t) => {
              const parsed = parseFeatureLine(t);
              return { id: t, title: parsed.name || t, description: parsed.description || t };
            }),
          },
        ]}
      />
    </div>
  );
}

/** Atributos que le faltan al héroe para la clase («INT 13»), para explicar por qué no está disponible. */
function missingMins(attrs: Attrs, cls: ClassDef): string {
  return (Object.entries(cls.minAttrs ?? {}) as [AttrKey, number | undefined][])
    .filter(([k, min]) => min != null && attrs[k] < min)
    .map(([k, min]) => `${ATTRS.find((a) => a.key === k)?.label ?? k.toUpperCase()} ${min}`)
    .join(", ");
}

/** Vista previa corta de un rasgo (sin el pipe «Título | …»). */
function featurePreview(raw: string): string {
  const p = parseFeatureLine(raw);
  if (p.name && p.description && p.name !== p.description) return `${p.name}: ${p.description}`;
  return p.description || p.name || raw;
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

/** Asistente multipaso de creación según AME o Crónicas (opcionalmente ligado a una liga). */
export function HeroWizard({
  groups,
  defaultSystem = "aventuras",
  catalogsBySystem,
  league = null,
  packs = [],
  kitPresets = [],
  preferredGroupId = "",
}: {
  groups: GroupOpt[];
  defaultSystem?: GameSystemId;
  catalogsBySystem?: Partial<Record<GameSystemId, ReturnType<typeof getBundle>>>;
  league?: LeagueForgeContext | null;
  packs?: LeagueEquipmentPack[];
  /** Kits globales (modo libre / complemento). */
  kitPresets?: LeagueEquipmentPack[];
  preferredGroupId?: string;
}) {
  const leagueLocked = !!league;
  const forgeLevel = Math.max(1, league?.starting_level ?? 1);
  const packsMode = league?.equipment_mode === "packs";
  const allowedMethods = (league?.attr_methods?.length ? league.attr_methods : ["3d6", "4d6"]).filter(
    (m): m is "3d6" | "4d6" => m === "3d6" || m === "4d6",
  );

  const [step, setStep] = useState(0);
  const [system, setSystem] = useState<GameSystemId>(league?.game_system ?? defaultSystem);
  const [spellPage, setSpellPage] = useState(0);
  const [method, setMethod] = useState<"3d6" | "4d6">(allowedMethods[0] ?? "3d6");
  const [attrs, setAttrs] = useState(emptyAttrs);
  /** Tirada única; se reasigna a FUE…CAR sin relanzar ni editar a mano. */
  const [rolledPool, setRolledPool] = useState<number[] | null>(null);
  const [rolled, setRolled] = useState(false);
  const [name, setName] = useState("");
  const [ancestry, setAncestry] = useState("");
  const [klass, setKlass] = useState("");
  const [alignment, setAlignment] = useState("");
  const [deity, setDeity] = useState("");
  const [groupId, setGroupId] = useState(preferredGroupId);
  const [gold, setGold] = useState(0);
  const [cart, setCart] = useState<{ item: CatalogItem; qty: number }[]>([]);
  const [packId, setPackId] = useState("");
  const [spellIds, setSpellIds] = useState<string[]>([]);
  const [spellQ, setSpellQ] = useState("");
  const [itemQ, setItemQ] = useState("");
  const [gearTab, setGearTab] = useState<"weapon" | "armor" | "gear">("weapon");
  const [appearance, setAppearance] = useState("");
  const [backstory, setBackstory] = useState("");
  const [portraitBlob, setPortraitBlob] = useState<Blob | null>(null);
  const [portraitPixelated, setPortraitPixelated] = useState(false);
  const [portraitPreview, setPortraitPreview] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (leagueLocked && league) {
      setSystem(league.game_system);
      const m = (league.attr_methods ?? []).find((x) => x === "3d6" || x === "4d6") as "3d6" | "4d6" | undefined;
      if (m) setMethod(m);
    }
  }, [league, leagueLocked]);

  const bundle = useMemo(
    () => catalogsBySystem?.[system] ?? getBundle(system),
    [system, catalogsBySystem],
  );
  const classes = useMemo(
    () => bundle.classes.filter((c) => isAllowed(league?.allowed_class_ids, c.id, c.name)),
    [bundle.classes, league?.allowed_class_ids],
  );
  const species = useMemo(
    () => bundle.species.filter((s) => isAllowed(league?.allowed_species_ids, s.id, s.name)),
    [bundle.species, league?.allowed_species_ids],
  );
  const alignments = useMemo(() => {
    if (!league?.allowed_alignments?.length) return bundle.alignments;
    return bundle.alignments.filter((a) =>
      league.allowed_alignments!.some((x) => foldId(x) === foldId(a)),
    );
  }, [bundle.alignments, league?.allowed_alignments]);

  const classDef = classes.find((c) => c.id === klass || c.name === klass) ?? bundle.classes.find((c) => c.id === klass || c.name === klass);
  const catalogs = bundle.catalogs;
  const speciesDef = species.find((s) => s.name === ancestry || s.id === ancestry) ?? bundle.species.find((s) => s.name === ancestry || s.id === ancestry);

  const availablePacks = useMemo(() => {
    const active = packs.filter((p) => p.active);
    if (!klass || !classDef) return active;
    return active.filter((p) => {
      if (!p.class_ids?.length) return true;
      return p.class_ids.some(
        (id) => foldId(id) === foldId(classDef.id) || foldId(id) === foldId(classDef.name),
      );
    });
  }, [packs, klass, classDef]);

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
    const startLv = classDef.spellcastingStartLevel ?? 1;
    if (forgeLevel < startLv) return [] as Spell[];
    const lists = classDef.spellLists;
    const maxSpellLv = Math.min(9, forgeLevel);
    const list = catalogs.spells.filter((s) => {
      const lvl = Math.min(...lists.map((l) => s.levels?.[l] ?? (s.lists.includes(l) ? s.level : 99)));
      return lvl <= maxSpellLv;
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
  }, [klass, classDef, catalogs.spells, spellQ, forgeLevel]);

  const SPELL_PAGE = 40;
  const spellPages = Math.max(1, Math.ceil(classSpells.length / SPELL_PAGE));
  const pagedSpells = classSpells.slice(spellPage * SPELL_PAGE, spellPage * SPELL_PAGE + SPELL_PAGE);

  const startingBuild = useMemo(() => {
    if (!classDef) return null;
    return buildStartingHeroStats(system, classDef, attrs.con, forgeLevel);
  }, [classDef, system, attrs.con, forgeLevel]);

  const spent = packsMode ? 0 : cart.reduce((s, c) => s + (c.item.costGold ?? 0) * c.qty, 0);
  const remaining = packsMode ? gold : Math.max(0, gold - spent);
  const acEst = estimateAc(system, attrs, cart);
  const hpEst = startingBuild?.hp_max ?? Math.max(1, (classDef?.hitDie ?? 6) + attrModFor(system, attrs.con));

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
    if (packsMode) return;
    const dice = classDef?.startingGoldDice ?? "3d6x10";
    setGold(parseDiceExpr(dice));
  }

  /** Aplica un pack de liga: inventario fijo + oro restante del pack. */
  function selectPack(pack: LeagueEquipmentPack) {
    setPackId(pack.id);
    setCart(packItemsToCart(pack, system));
    setGold(Math.max(0, pack.gold));
    setErr(null);
  }

  /** Aplica un kit preset (no bloquea compra libre). */
  function applyKitPreset(pack: LeagueEquipmentPack) {
    setPackId("");
    setCart(packItemsToCart(pack, system));
    setGold(Math.max(0, pack.gold));
    setErr(null);
  }

  const availableKits = useMemo(() => {
    return kitPresets.filter((p) => {
      if (!p.active) return false;
      if (!p.class_ids?.length) return true;
      if (!klass) return true;
      const id = classDef?.id;
      return !!id && p.class_ids.includes(id);
    });
  }, [kitPresets, klass, classDef]);

  function addItem(item: CatalogItem) {
    if (packsMode) return;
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
      if (league?.allowed_alignments?.length && !alignment) return "Elige un alineamiento permitido por la liga.";
    }
    if (i >= 3) {
      if (packsMode) {
        if (!packId) return "Elige un pack de equipo de la liga.";
      } else {
        if (gold <= 0 && classDef) return "Tira el dinero inicial antes de comprar equipo.";
        if (spent > gold) return "Has gastado más oro del disponible.";
      }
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
    // Revalida identidad + equipo antes de forjar (no confiar solo en la navegación por pasos).
    for (const s of [0, 1, 2, 3] as const) {
      const msg = validateStep(s);
      if (msg) {
        setErr(msg);
        setStep(s);
        return;
      }
    }
    if (!classDef) {
      setErr("Elige una clase.");
      setStep(2);
      return;
    }

    if (packsMode && !packId) {
      setErr("Elige un pack de equipo de la liga.");
      setStep(3);
      return;
    }
    if (league?.allowed_alignments?.length && !alignment) {
      setErr("Elige un alineamiento permitido por la liga.");
      setStep(2);
      return;
    }

    const build = startingBuild ?? buildStartingHeroStats(system, classDef, attrs.con, forgeLevel);
    const features = build.features.length ? build.features : (classDef.features ?? []);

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
    fd.set("hp", String(build.hp));
    fd.set("hp_max", String(build.hp_max));
    fd.set("ac", acEst == null ? "" : String(acEst));
    fd.set("gold", String(remaining));
    fd.set("level", String(build.level));
    fd.set("xp", String(build.xp));
    fd.set("appearance", appearance);
    fd.set("backstory", backstory);
    fd.set("portrait_url", "");
    if (portraitBlob) {
      fd.set("portrait_image", portraitBlob, "portrait.png");
      if (portraitPixelated) fd.set("portrait_pixelated", "1");
    }
    if (league) {
      fd.set("league_id", league.id);
      fd.set("class_id", classDef.id);
      if (packsMode && packId) fd.set("equipment_pack_id", packId);
    }
    fd.set(
      "inventory_json",
      JSON.stringify(
        cart.map((c) => ({
          catalog_id: c.item.id.startsWith("pack-") ? null : c.item.id,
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
        class_features: features,
        class_weapons: classDef.weapons ?? [],
        class_armor: classDef.armor ?? [],
        species_traits: speciesDef?.traits ?? [],
        species_skill_notes: speciesDef?.skillNotes ?? [],
        species_languages: speciesDef?.languages ?? [],
        origin_league_id: league?.id ?? null,
        equipment_pack_id: packsMode ? packId || null : null,
        starting_hp_rolls: build.hpRolls,
        forge_level: build.level,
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

  const draftInner = (compact: boolean) => (
    <>
      <h3 className="panel-title !mx-0 !mt-0">Borrador</h3>
      <p className="font-heading text-xl text-gold-bright">{name || "Sin nombre"}</p>
      <p className="mt-1 text-sm text-gold">{systemLabel(system)}</p>
      <p className="mt-2 text-sm text-muted-strong">
        {[classDef?.name, ancestry, `nv ${forgeLevel}`].filter(Boolean).join(" · ") || "Elige reglamento y clase"}
      </p>
      {league && <p className="mt-1 text-sm text-gold">Liga: {league.name}</p>}
      {!compact && (
        <dl className="mt-3 grid grid-cols-3 gap-2 text-center text-sm">
          {ATTRS.map((a) => (
            <div
              key={a.key}
              className={`rounded-none border border-stone-light p-1 ${classDef?.primaries?.includes(a.key) ? "border-gold" : ""}`}
            >
              <dt className="text-muted-strong">{a.label}</dt>
              <dd>
                {attrs[a.key]}{" "}
                <span className="text-muted-strong">
                  ({mod(a.key) >= 0 ? "+" : ""}
                  {mod(a.key)})
                </span>
              </dd>
            </div>
          ))}
        </dl>
      )}
      <p className="mt-3 text-sm">
        PG {hpEst} · CA {acEst ?? "—"} · {remaining} mo
      </p>
      <p className="text-sm text-muted-strong">
        {cart.length} objetos · {spellIds.length} conjuros
      </p>
    </>
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="flex min-w-0 flex-col gap-6">
        <p className="text-sm text-muted-strong">
          Sigue los pasos en orden. Al final guardarás el Héroe; tu Director deberá validarlo antes de jugar en Liga.{" "}
          <a href={`/compendio?sistema=${system}`} target="_blank" rel="noopener">
            Consultar el compendio
          </a>{" "}
          (se abre en otra pestaña).
        </p>
        <ol className="flex flex-wrap gap-2" aria-label="Pasos del asistente">
          {STEPS.map((label, i) => (
            <li key={label}>
              <button
                type="button"
                className={`badge ${i === step ? "badge-gold" : i < step ? "badge-venom" : "badge-ghost"}`}
                aria-current={i === step ? "step" : undefined}
                onClick={() => goTo(i)}
              >
                <span className="tabular-nums">{i + 1}.</span> {label}
              </button>
            </li>
          ))}
        </ol>

        {err && (
          <p className="dialog-box err text-sm" role="alert" aria-live="assertive">
            {err}
          </p>
        )}

        {step === 0 && (
          <div className="flex flex-col gap-4">
            {league && (
              <p className="dialog-box text-sm">
                Forja para <span className="text-gold">{league.name}</span>
                {forgeLevel > 1 ? ` · nivel de entrada ${forgeLevel}` : ""}
                {packsMode ? " · equipo por packs" : ""}
                {league.hero_creation_guidelines ? (
                  <span className="mt-2 block text-muted">{league.hero_creation_guidelines}</span>
                ) : null}
              </p>
            )}
            <div className="grid gap-4 md:grid-cols-2">
              {(
                [
                  {
                    id: "aventuras" as const,
                    title: "Aventuras en la Marca del Este",
                    blurb: "Sistema clásico OSR de la Marca (Clásicos). Elige esto si tu mesa juega Aventuras.",
                  },
                  {
                    id: "cronicas" as const,
                    title: "Crónicas de la Marca del Este",
                    blurb: "Reglamento ampliado: especie y clase por separado. Elige esto si tu mesa juega Crónicas.",
                  },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  disabled={leagueLocked && league?.game_system !== opt.id}
                  aria-pressed={system === opt.id}
                  className={`border border-stone-light bg-ink/[0.04] p-4 text-left transition disabled:cursor-not-allowed disabled:opacity-40 ${
                    system === opt.id ? "border-gold bg-ink/[0.06]" : "hover:border-gold/60"
                  }`}
                  onClick={() => {
                    if (leagueLocked) return;
                    setSystem(opt.id);
                    setKlass("");
                    setAncestry("");
                    setSpellIds([]);
                    setCart([]);
                    setGold(0);
                    setPackId("");
                  }}
                >
                  <SystemSeal system={opt.id} size="lg" />
                  <p className="mt-3 font-heading text-lg text-gold-bright">{opt.title}</p>
                  <p className="mt-2 text-sm text-muted">{opt.blurb}</p>
                  <p className="mt-3 text-xs text-muted-strong">
                    {(catalogsBySystem?.[opt.id] ?? getBundle(opt.id)).catalogs.spells.length} conjuros ·{" "}
                    {(catalogsBySystem?.[opt.id] ?? getBundle(opt.id)).catalogs.weapons.length} armas
                  </p>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="flex flex-col gap-4">
            {!rolled ? (
              <div className="flex flex-col gap-3">
                <p className="text-sm text-muted">Elige cómo tirar, pulsa «Tirar atributos» y asigna cada resultado a FUE, DES, CON, INT, SAB y CAR.</p>
                <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
                  <label className="field min-w-[12rem] flex-1">
                    <span>Método</span>
                    <select className="input" value={method} onChange={(e) => setMethod(e.target.value as "3d6" | "4d6")}>
                      {allowedMethods.includes("3d6") && <option value="3d6">3d6 (reroll ≤5)</option>}
                      {allowedMethods.includes("4d6") && <option value="4d6">4d6 descartando el menor</option>}
                    </select>
                  </label>
                  <button type="button" className="btn sm:self-end" onClick={rollAttrs}>
                    Tirar atributos
                  </button>
                </div>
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
                  {species.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      aria-pressed={ancestry === s.name}
                      className={`wizard-choice ${ancestry === s.name ? "is-active" : ""}`}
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
                        <p className="mt-1 line-clamp-2 text-xs text-muted-strong">
                          {s.traits?.[0] ? featurePreview(s.traits[0]) : s.notes}
                        </p>
                      )}
                    </button>
                  ))}
                </div>
                {speciesDef && (
                  <div className="mt-3 border border-gold-dark/50 bg-ink/[0.04] p-3">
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
              {(() => {
                const card = (c: ClassDef, ok: boolean) => (
                  <button
                    key={c.id}
                    type="button"
                    disabled={!ok}
                    aria-pressed={klass === c.id}
                    className={`wizard-choice ${klass === c.id ? "is-active" : ""}`}
                    onClick={() => {
                      setKlass(c.id);
                      setSpellIds([]);
                      setGold(0);
                      setPackId("");
                      setCart([]);
                      if (system === "aventuras" && c.raceAsClass) setAncestry(c.name);
                    }}
                  >
                    <p className="font-heading text-gold">
                      {c.name}
                      {c.raceAsClass ? " (raza-clase)" : ""}
                    </p>
                    <p className="text-sm text-muted-strong">
                      DG d{c.hitDie}
                      {c.primaries?.length
                        ? ` · Primarias: ${c.primaries.map((k) => ATTRS.find((x) => x.key === k)?.label ?? k.toUpperCase()).join(", ")}`
                        : ""}
                    </p>
                    {ok && c.features?.[0] && (
                      <p className="mt-1 line-clamp-2 text-sm text-muted">{featurePreview(c.features[0])}</p>
                    )}
                    {!ok && <p className="mt-1 text-sm t-red">Necesita {missingMins(attrs, c)}</p>}
                  </button>
                );
                const open = classes.filter((c) => meetsMins(attrs, c));
                const closed = classes.filter((c) => !meetsMins(attrs, c));
                return (
                  <>
                    <div className="grid gap-2 sm:grid-cols-2">{open.map((c) => card(c, true))}</div>
                    {closed.length > 0 && (
                      <details className="fold mt-3">
                        <summary className="fold__summary">
                          <span className="text-muted-strong">
                            No disponibles con tus atributos <span className="tabular-nums">· {closed.length}</span>
                          </span>
                        </summary>
                        <div className="grid gap-2 pt-3 sm:grid-cols-2">{closed.map((c) => card(c, false))}</div>
                      </details>
                    )}
                  </>
                );
              })()}
              {classDef && (
                <div className="mt-3 border border-gold-dark/50 bg-ink/[0.04] p-3">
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
                  {alignments.map((a) => (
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
                  <option value="">— Errante (sin compañía aún) —</option>
                  {groups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
                <small>Tu Director solo ve, y puede validar, los héroes de su Compañía. Si aún no tienes código, deja Errante y asígnalo después.</small>
              </label>
              <label className="field md:col-span-2">
                <span>Apariencia</span>
                <textarea className="input" rows={2} value={appearance} onChange={(e) => setAppearance(e.target.value)} />
              </label>
              <label className="field md:col-span-2">
                <span>Trasfondo</span>
                <textarea className="input" rows={3} value={backstory} onChange={(e) => setBackstory(e.target.value)} />
              </label>
              <div className="md:col-span-2">
                <ImageStudio
                  kind="portrait"
                  currentUrl={portraitPreview}
                  label="Retrato del héroe"
                  onPrepared={(blob, url, pixelated) => {
                    if (portraitPreview) URL.revokeObjectURL(portraitPreview);
                    setPortraitBlob(blob);
                    setPortraitPreview(url);
                    setPortraitPixelated(!!pixelated);
                  }}
                />
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="flex flex-col gap-4">
            {packsMode ? (
              <>
                <p className="text-sm text-muted">
                  Esta Liga asigna un pack fijo de equipo: elige uno de la lista (no hay tienda libre en la forja).
                </p>
                {!availablePacks.length ? (
                  <p className="dialog-box err text-sm" role="alert">No hay packs activos para tu clase. Avisa a la organización.</p>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {availablePacks.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        aria-pressed={packId === p.id}
                        className={`border border-stone-light p-3 text-left ${packId === p.id ? "border-gold bg-ink/[0.06]" : ""}`}
                        onClick={() => selectPack(p)}
                      >
                        <p className="font-heading text-gold">{p.name}</p>
                        {p.description && <p className="mt-1 text-sm text-muted">{p.description}</p>}
                        <p className="mt-2 text-sm text-bone">
                          {(p.items ?? []).map((i) => `${i.qty ?? 1}× ${i.name}`).join(", ") || "Sin ítems"}
                        </p>
                        <p className="mt-1 text-sm text-gold">{p.gold} mo restantes</p>
                      </button>
                    ))}
                  </div>
                )}
                {packId && cart.length > 0 && (
                  <ul className="rows">
                    {cart.map((c) => (
                      <li key={c.item.id}>
                        {c.qty}× {c.item.name}
                      </li>
                    ))}
                  </ul>
                )}
              </>
            ) : (
              <>
                <p className="text-sm text-muted">Primero tira el oro inicial de tu clase; luego compra armas, armadura y pertrechos sin pasarte del presupuesto. También puedes partir de un kit sugerido.</p>
                {availableKits.length > 0 && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {availableKits.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        className="border border-stone-light p-3 text-left hover:border-gold"
                        onClick={() => applyKitPreset(p)}
                      >
                        <p className="font-heading text-gold">{p.name}</p>
                        {p.description && <p className="mt-1 text-sm text-muted">{p.description}</p>}
                        <p className="mt-2 text-sm text-bone">
                          {(p.items ?? []).map((i) => `${i.qty ?? 1}× ${i.name}`).join(", ") || "Sin ítems"}
                        </p>
                        <p className="mt-1 text-sm text-gold">{p.gold} mo</p>
                      </button>
                    ))}
                  </div>
                )}
                <div className="flex flex-wrap items-end gap-3">
                  <button type="button" className="btn" onClick={rollGold} disabled={!klass}>
                    Tirar oro inicial ({classDef?.startingGoldDice ?? "—"})
                  </button>
                  <p className="text-bone">
                    Bolsa: <span className="text-gold">{gold}</span> mo · Gastado {spent} · Quedan{" "}
                    <span className="text-gold">{remaining}</span>
                  </p>
                </div>
                <div className="h-2 w-full bg-stone-light">
                  <div
                    className="h-full bg-gold"
                    style={{ width: `${gold > 0 ? Math.min(100, (spent / gold) * 100) : 0}%` }}
                  />
                </div>
                <div className="quiet-tabs" role="tablist" aria-label="Tipo de equipo">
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
                      role="tab"
                      className={`quiet-tab ${gearTab === id ? "is-active" : ""}`}
                      aria-selected={gearTab === id}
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
                <div className="max-h-72 overflow-auto border border-stone-light p-2 flex flex-col">
                  {shop.slice(0, 80).map((item) => {
                    const use = canUseItem(item, classDef, attrs);
                    return (
                      <ItemRuleCard
                        key={item.id}
                        item={item}
                        titleClassName={use.ok ? "text-gold" : "text-muted"}
                        actions={
                          <>
                            {!use.ok && <span className="text-xs t-red">{use.reason}</span>}
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              disabled={!use.ok || (item.costGold ?? 0) > remaining}
                              onClick={() => addItem(item)}
                            >
                              Añadir
                            </button>
                          </>
                        }
                      />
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
              </>
            )}
          </div>
        )}

        {step === 4 && (
          <div className="flex flex-col gap-4">
            {!classDef?.spellLists?.length ? (
              <p className="text-muted-strong">Esta clase no prepara conjuros al forjar.</p>
            ) : forgeLevel < (classDef.spellcastingStartLevel ?? 1) ? (
              <p className="text-muted-strong">
                {classDef.name} gana conjuros a partir del nivel {classDef.spellcastingStartLevel}. Puedes continuar sin
                grimorio.
              </p>
            ) : (
              <>
                <p className="text-bone">
                  Grimorio hasta nv {forgeLevel} ({classSpells.length} coincidencias).
                </p>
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
                <div className="max-h-96 overflow-auto border border-stone-light p-2 flex flex-col">
                  {pagedSpells.map((s) => (
                    <SpellRuleCard
                      key={s.id}
                      spell={s}
                      actions={
                        <label
                          className="flex cursor-pointer items-center gap-2"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <input
                            className="check"
                            type="checkbox"
                            checked={spellIds.includes(s.id)}
                            onChange={() => toggleSpell(s.id)}
                          />
                          <span className="sr-only">Seleccionar {s.name}</span>
                        </label>
                      }
                    />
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
            <div className="mb-3">
              <SystemSeal system={system} size="md" />
            </div>
            <p className="mb-4 text-gold-dark">
              {[ancestry, classDef?.name, alignment, `nv ${forgeLevel}`, league?.name].filter(Boolean).join(" · ")}
            </p>
            <p>
              PG {hpEst} · CA {acEst ?? "—"} · Oro {remaining} mo
              {startingBuild ? ` · ${startingBuild.xp} PX` : ""}
            </p>
            {startingBuild && startingBuild.hpRolls.length > 1 && (
              <p className="mt-1 text-sm text-gold-dark">
                PG por nivel:{" "}
                {startingBuild.hpRolls.map((r) => `nv${r.level}+${r.gained}`).join(", ")}
              </p>
            )}
            <p className="mt-2">
              {ATTRS.map((a) => `${a.label} ${attrs[a.key]}`).join(" · ")}
            </p>
            {cart.length > 0 && (
              <p className="mt-3">
                Equipo{packsMode ? " (pack)" : ""}: {cart.map((c) => `${c.qty}× ${c.item.name}`).join(", ")}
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
            {(startingBuild?.features ?? classDef?.features)?.length ? (
              <>
                <h3>Rasgos de clase</h3>
                <ul>
                  {(startingBuild?.features ?? classDef?.features ?? []).map((f) => (
                    <li key={f}>{featurePreview(f)}</li>
                  ))}
                </ul>
              </>
            ) : null}
            {speciesDef && (speciesDef.traits?.length || speciesDef.skillNotes?.length) ? (
              <>
                <h3>Rasgos de especie</h3>
                <ul>
                  {[...(speciesDef.traits ?? []), ...(speciesDef.skillNotes ?? [])].map((f) => (
                    <li key={f}>{featurePreview(f)}</li>
                  ))}
                </ul>
              </>
            ) : null}
            {appearance && <p className="mt-3 italic">{appearance}</p>}
            {backstory && <p className="mt-2">{backstory}</p>}
          </article>
        )}

        <div className="mt-4 flex flex-wrap justify-between gap-3">
          <button type="button" className="btn btn-ghost min-h-11" disabled={step === 0} onClick={() => setStep((s) => Math.max(0, s - 1))}>
            Atrás
          </button>
          {step < STEPS.length - 1 ? (
            <button type="button" className="btn min-h-11" onClick={goNext}>
              Siguiente
            </button>
          ) : (
            <button type="button" className="btn btn-mana min-h-11" disabled={pending} onClick={submit}>
              {pending ? "Forjando…" : "Forjar héroe"}
            </button>
          )}
        </div>
      </div>
      {/* En móvil el borrador va tras los pasos para que el asistente entre en el primer viewport. */}
      <aside className="panel lg:hidden" aria-label="Borrador del héroe">
        {draftInner(true)}
      </aside>
      <aside className="panel sticky top-4 hidden self-start lg:block" aria-label="Borrador del héroe">
        {draftInner(false)}
      </aside>
    </div>
  );
}

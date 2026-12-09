"use client";

import { useMemo, useState } from "react";
import { CatalogMultiPicker, type CatalogOption } from "@/components/CatalogMultiPicker";
import { GameIconPicker } from "@/components/GameIconPicker";
import { TagChipsEditor } from "@/components/TagChipsEditor";
import { inventoryKindText } from "@/lib/format";

export type RuleItemFormDefaults = {
  id: string;
  game_system: "aventuras" | "cronicas";
  kind: string;
  name: string;
  cost: number | null;
  costLabel: string;
  damage: string;
  damageTwoHands: string;
  ac_bonus: number | null;
  ac_ame: number | null;
  acAmeAlt: number | null;
  acBonusHead: number | null;
  ve: number | null;
  weightKg: number | null;
  rangeM: number | null;
  capacity: number | null;
  attackers: number | null;
  valueGold: number | null;
  spellLevel: number | null;
  category: string;
  description: string;
  image_url: string;
  tags: string[];
  minAttrs: Partial<Record<"str" | "dex" | "con" | "int" | "wis" | "cha", number>>;
  allowedClassIds: string[];
  forbiddenClassIds: string[];
  gameIcon: string;
};

const KIND_OPTIONS = ["weapon", "armor", "shield", "gear", "magic", "custom"] as const;

const CATEGORY_BY_KIND: Record<string, string[]> = {
  weapon: ["cuerpo-a-cuerpo", "distancia", "municion", "arrojadiza"],
  armor: ["armadura", "yelmo"],
  shield: ["escudo"],
  gear: ["contenedor", "herramienta", "montura", "luz", "viaje", "varios"],
  magic: ["arma", "armadura-escudo", "pocion", "pergamino", "anillo", "vara", "baston", "maravilla", "tesoro"],
  custom: ["varios"],
};

const TAG_SUGGESTIONS = [
  "2h",
  "distancia",
  "municion",
  "metal",
  "madera",
  "ligera",
  "media",
  "pesada",
  "magico",
  "consumible",
];

function slugify(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);
}

function optNum(v: number | null | undefined): string {
  return v == null || Number.isNaN(v) ? "" : String(v);
}

/**
 * Alta/edición visual de objetos del catálogo de reglas.
 * Sustituye el textarea JSON: campos por tipo, chips y selector de clases.
 */
export function RuleItemForm({
  isNew,
  defaults,
  classesBySystem,
}: {
  isNew: boolean;
  defaults: RuleItemFormDefaults;
  classesBySystem: { aventuras: CatalogOption[]; cronicas: CatalogOption[] };
}) {
  const [system, setSystem] = useState<"aventuras" | "cronicas">(defaults.game_system);
  const [kind, setKind] = useState(defaults.kind || "gear");
  const [name, setName] = useState(defaults.name);
  const [id, setId] = useState(defaults.id);
  const [idTouched, setIdTouched] = useState(!isNew);

  const classOptions = useMemo(
    () => (system === "cronicas" ? classesBySystem.cronicas : classesBySystem.aventuras),
    [system, classesBySystem],
  );

  const categorySuggestions = CATEGORY_BY_KIND[kind] ?? CATEGORY_BY_KIND.custom;

  const syncIdFromName = (nextName: string) => {
    setName(nextName);
    if (!isNew || idTouched) return;
    const prefix = system === "cronicas" ? "crm" : "ame";
    const slug = slugify(nextName);
    setId(slug ? `${prefix}-${kind}-${slug}` : "");
  };

  const showWeapon = kind === "weapon";
  const showArmor = kind === "armor" || kind === "shield";
  const showShield = kind === "shield";
  const showMagic = kind === "magic";
  const showGearish = kind === "gear" || kind === "custom" || kind === "magic";

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-3 md:grid-cols-2">
        <label className="field">
          <span>Sistema</span>
          <select
            className="input"
            name="game_system"
            value={system}
            onChange={(e) => {
              const next = e.target.value === "cronicas" ? "cronicas" : "aventuras";
              setSystem(next);
              if (isNew && !idTouched && name) {
                const prefix = next === "cronicas" ? "crm" : "ame";
                setId(`${prefix}-${kind}-${slugify(name)}`);
              }
            }}
          >
            <option value="aventuras">Aventuras en la Marca del Este</option>
            <option value="cronicas">Crónicas de la Marca del Este</option>
          </select>
        </label>
        <label className="field">
          <span>Tipo</span>
          <select
            className="input"
            name="kind"
            value={kind}
            onChange={(e) => {
              const next = e.target.value;
              setKind(next);
              if (isNew && !idTouched && name) {
                const prefix = system === "cronicas" ? "crm" : "ame";
                setId(`${prefix}-${next}-${slugify(name)}`);
              }
            }}
          >
            {KIND_OPTIONS.map((k) => (
              <option key={k} value={k}>
                {inventoryKindText(k)}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="field">
        <span>Nombre</span>
        <input
          className="input"
          name="name"
          required
          value={name}
          onChange={(e) => syncIdFromName(e.target.value)}
        />
      </label>

      <label className="field">
        <span>ID</span>
        <input
          className="input"
          name="id"
          required
          value={id}
          readOnly={!isNew}
          onChange={(e) => {
            setIdTouched(true);
            setId(e.target.value.trim());
          }}
        />
        {isNew && <small>Se genera solo; puedes editarlo antes de guardar.</small>}
      </label>

      <fieldset className="grid gap-3 border border-stone-light p-3 md:grid-cols-3">
        <legend className="px-1 font-heading text-sm text-gold">Economía y categoría</legend>
        <label className="field">
          <span>Coste (mo)</span>
          <input className="input" name="cost" type="number" min={0} defaultValue={optNum(defaults.cost)} />
        </label>
        <label className="field">
          <span>Etiqueta de precio</span>
          <input
            className="input"
            name="cost_label"
            defaultValue={defaults.costLabel}
            placeholder="15 mo / 5 mp…"
          />
        </label>
        <label className="field">
          <span>Categoría</span>
          <input
            className="input"
            name="category"
            defaultValue={defaults.category}
            list="rule-item-categories"
            placeholder={categorySuggestions[0] ?? "varios"}
          />
          <datalist id="rule-item-categories">
            {categorySuggestions.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </label>
        {showMagic && (
          <>
            <label className="field">
              <span>Valor de mercado (mo)</span>
              <input className="input" name="value_gold" type="number" min={0} defaultValue={optNum(defaults.valueGold)} />
            </label>
            <label className="field">
              <span>Nivel de conjuro</span>
              <input className="input" name="spell_level" type="number" min={0} defaultValue={optNum(defaults.spellLevel)} />
            </label>
          </>
        )}
      </fieldset>

      {(showWeapon || showArmor) && (
        <fieldset className="grid gap-3 border border-stone-light p-3 md:grid-cols-3">
          <legend className="px-1 font-heading text-sm text-gold">Combate</legend>
          {showWeapon && (
            <>
              <label className="field">
                <span>Daño</span>
                <input className="input" name="damage" defaultValue={defaults.damage} placeholder="1d8" />
              </label>
              <label className="field">
                <span>Daño a dos manos</span>
                <input className="input" name="damage_two_hands" defaultValue={defaults.damageTwoHands} placeholder="1d10" />
              </label>
              <label className="field">
                <span>Alcance (m)</span>
                <input className="input" name="range_m" type="number" min={0} step="0.1" defaultValue={optNum(defaults.rangeM)} />
              </label>
            </>
          )}
          {showArmor && (
            <>
              <label className="field">
                <span>Bonus CA (Crónicas)</span>
                <input className="input" name="ac_bonus" type="number" defaultValue={optNum(defaults.ac_bonus)} />
              </label>
              <label className="field">
                <span>CA AME</span>
                <input className="input" name="ac_ame" type="number" defaultValue={optNum(defaults.ac_ame)} />
              </label>
              <label className="field">
                <span>CA AME alt.</span>
                <input className="input" name="ac_ame_alt" type="number" defaultValue={optNum(defaults.acAmeAlt)} />
              </label>
              {kind === "armor" && (
                <label className="field">
                  <span>Bonus CA yelmo</span>
                  <input className="input" name="ac_bonus_head" type="number" defaultValue={optNum(defaults.acBonusHead)} />
                </label>
              )}
              {showShield && (
                <label className="field">
                  <span>Atacantes cubiertos</span>
                  <input className="input" name="attackers" type="number" min={0} defaultValue={optNum(defaults.attackers)} />
                </label>
              )}
            </>
          )}
        </fieldset>
      )}

      {/* Conservar valores al cambiar de tipo sin perder datos ya guardados. */}
      {!showWeapon && <input type="hidden" name="damage" value={defaults.damage} />}
      {!showWeapon && <input type="hidden" name="damage_two_hands" value={defaults.damageTwoHands} />}
      {!showWeapon && <input type="hidden" name="range_m" value={optNum(defaults.rangeM)} />}
      {!showArmor && <input type="hidden" name="ac_bonus" value={optNum(defaults.ac_bonus)} />}
      {!showArmor && <input type="hidden" name="ac_ame" value={optNum(defaults.ac_ame)} />}
      {!showArmor && <input type="hidden" name="ac_ame_alt" value={optNum(defaults.acAmeAlt)} />}
      {kind !== "armor" && <input type="hidden" name="ac_bonus_head" value={optNum(defaults.acBonusHead)} />}
      {!showShield && <input type="hidden" name="attackers" value={optNum(defaults.attackers)} />}
      {!showMagic && <input type="hidden" name="value_gold" value={optNum(defaults.valueGold)} />}
      {!showMagic && <input type="hidden" name="spell_level" value={optNum(defaults.spellLevel)} />}

      <fieldset className="grid gap-3 border border-stone-light p-3 md:grid-cols-3">
        <legend className="px-1 font-heading text-sm text-gold">Peso y carga</legend>
        <label className="field">
          <span>Peso (kg)</span>
          <input className="input" name="weight_kg" type="number" min={0} step="0.1" defaultValue={optNum(defaults.weightKg)} />
        </label>
        <label className="field">
          <span>Estorbo / VE</span>
          <input className="input" name="ve" type="number" step="0.1" defaultValue={optNum(defaults.ve)} />
        </label>
        {showGearish && (
          <label className="field">
            <span>Capacidad</span>
            <input className="input" name="capacity" type="number" min={0} defaultValue={optNum(defaults.capacity)} />
          </label>
        )}
        {!showGearish && <input type="hidden" name="capacity" value={optNum(defaults.capacity)} />}
      </fieldset>

      <TagChipsEditor name="tags" defaultTags={defaults.tags} suggestions={TAG_SUGGESTIONS} />

      <GameIconPicker defaultValue={defaults.gameIcon} />

      <fieldset className="grid gap-3 border border-stone-light p-3 md:grid-cols-3">
        <legend className="px-1 font-heading text-sm text-gold">Requisitos mínimos</legend>
        {(
          [
            ["req_str", "FUE", defaults.minAttrs.str],
            ["req_dex", "DES", defaults.minAttrs.dex],
            ["req_con", "CON", defaults.minAttrs.con],
            ["req_int", "INT", defaults.minAttrs.int],
            ["req_wis", "SAB", defaults.minAttrs.wis],
            ["req_cha", "CAR", defaults.minAttrs.cha],
          ] as const
        ).map(([field, label, val]) => (
          <label key={field} className="field">
            <span>{label}</span>
            <input className="input" name={field} type="number" min={0} defaultValue={optNum(val ?? null)} />
          </label>
        ))}
        <CatalogMultiPicker
          name="allowed_classes"
          label="Clases permitidas (vacío = todas)"
          options={classOptions}
          defaultSelected={defaults.allowedClassIds}
          hint="Restringe qué clases pueden usar este objeto."
        />
        <CatalogMultiPicker
          name="forbidden_classes"
          label="Clases prohibidas"
          options={classOptions}
          defaultSelected={defaults.forbiddenClassIds}
          hint="Vacío = ninguna clase prohibida."
        />
      </fieldset>

      <label className="field">
        <span>Descripción / notas</span>
        <textarea className="input" name="description" rows={4} defaultValue={defaults.description} />
      </label>

      <label className="field">
        <span>Imagen URL</span>
        <input className="input" name="image_url" type="url" defaultValue={defaults.image_url} placeholder="https://…" />
        <small>Opcional — bucket rule-assets o URL pública.</small>
      </label>
    </div>
  );
}

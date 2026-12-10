"use client";

import { useMemo, useState } from "react";
import { CatalogMultiPicker, type CatalogOption } from "@/components/CatalogMultiPicker";
import { LineListEditor } from "@/components/LineListEditor";
import { TagChipsEditor } from "@/components/TagChipsEditor";

export type RuleClassFormDefaults = {
  id: string;
  game_system: "aventuras" | "cronicas";
  name: string;
  hitDie: number;
  maxLevel: number | null;
  startingGoldDice: string;
  weaponMode: string;
  armorMode: string;
  weapons: string[];
  armor: string[];
  weaponTags: string[];
  armorTags: string[];
  spellLists: string[];
  spellcastingStartLevel: number | null;
  xpTable: string[];
  raceAsClass: boolean;
  notes: string;
  image_url: string;
  features: string[];
  /** Líneas `nivel: rasgo; rasgo` para progression. */
  progressionLines: string[];
  primaries: string[];
  minAttrs: Partial<Record<"str" | "dex" | "con" | "int" | "wis" | "cha", number>>;
  alignments: string[];
};

const ATTRS = [
  ["str", "FUE"],
  ["dex", "DES"],
  ["con", "CON"],
  ["int", "INT"],
  ["wis", "SAB"],
  ["cha", "CAR"],
] as const;

const SPELL_SUGGESTIONS = ["clerigo", "druida", "mago", "ilusionista"];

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
 * Alta/edición visual de clases de reglas — sin JSON manual.
 */
export function RuleClassForm({
  isNew,
  defaults,
  alignmentsBySystem,
}: {
  isNew: boolean;
  defaults: RuleClassFormDefaults;
  alignmentsBySystem: { aventuras: CatalogOption[]; cronicas: CatalogOption[] };
}) {
  const [system, setSystem] = useState<"aventuras" | "cronicas">(defaults.game_system);
  const [name, setName] = useState(defaults.name);
  const [id, setId] = useState(defaults.id);
  const [idTouched, setIdTouched] = useState(!isNew);
  const [weaponMode, setWeaponMode] = useState(defaults.weaponMode || "all");
  const [armorMode, setArmorMode] = useState(defaults.armorMode || "all");
  const [primaries, setPrimaries] = useState<string[]>(defaults.primaries);

  const alignmentOptions = useMemo(
    () => (system === "cronicas" ? alignmentsBySystem.cronicas : alignmentsBySystem.aventuras),
    [system, alignmentsBySystem],
  );

  const syncId = (nextName: string) => {
    setName(nextName);
    if (!isNew || idTouched) return;
    const prefix = system === "cronicas" ? "crm-class" : "ame-class";
    const slug = slugify(nextName);
    setId(slug ? `${prefix}-${slug}` : "");
  };

  const togglePrimary = (key: string) => {
    setPrimaries((prev) => (prev.includes(key) ? prev.filter((x) => x !== key) : [...prev, key]));
  };

  return (
    <div className="flex flex-col gap-4">
      <input type="hidden" name="primaries" value={primaries.join(",")} />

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
                setId(`${next === "cronicas" ? "crm-class" : "ame-class"}-${slugify(name)}`);
              }
            }}
          >
            <option value="aventuras">Aventuras</option>
            <option value="cronicas">Crónicas</option>
          </select>
        </label>
        <label className="field">
          <span>Nombre</span>
          <input className="input" name="name" required value={name} onChange={(e) => syncId(e.target.value)} />
        </label>
      </div>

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
        {isNew && <small>Se genera solo; editable antes de guardar.</small>}
      </label>

      <fieldset className="grid gap-3 border border-stone-light p-3 md:grid-cols-3">
        <legend className="px-1 font-heading text-sm text-gold">Progresión</legend>
        <label className="field">
          <span>Dado de golpe</span>
          <input className="input" type="number" name="hit_die" min={4} max={12} defaultValue={defaults.hitDie || 8} />
        </label>
        <label className="field">
          <span>Nivel máximo</span>
          <input className="input" type="number" name="max_level" min={1} defaultValue={optNum(defaults.maxLevel)} placeholder="∞" />
        </label>
        <label className="field">
          <span>Oro inicial (dados)</span>
          <input className="input" name="starting_gold" defaultValue={defaults.startingGoldDice} placeholder="3d6x10" />
        </label>
        <label className="flex items-center gap-2 md:col-span-3">
          <input type="checkbox" name="race_as_class" value="1" defaultChecked={defaults.raceAsClass} />
          <span>Raza-como-clase (AME)</span>
        </label>
      </fieldset>

      <fieldset className="grid gap-3 border border-stone-light p-3 md:grid-cols-3">
        <legend className="px-1 font-heading text-sm text-gold">Características</legend>
        <div className="md:col-span-3">
          <p className="mb-2 text-sm text-muted">Primarias / destacadas</p>
          <div className="flex flex-wrap gap-2">
            {ATTRS.map(([key, label]) => (
              <label key={key} className="flex cursor-pointer items-center gap-1 border border-stone-light px-2 py-1 text-sm">
                <input type="checkbox" checked={primaries.includes(key)} onChange={() => togglePrimary(key)} />
                {label}
              </label>
            ))}
          </div>
        </div>
        {ATTRS.map(([key, label]) => (
          <label key={key} className="field">
            <span>Mín. {label}</span>
            <input
              className="input"
              type="number"
              name={`min_${key}`}
              min={0}
              defaultValue={optNum(defaults.minAttrs[key] ?? null)}
            />
          </label>
        ))}
      </fieldset>

      <CatalogMultiPicker
        name="alignments"
        label="Alineamientos permitidos (vacío = cualquiera)"
        options={alignmentOptions}
        defaultSelected={defaults.alignments}
        hint="Marca solo si la clase restringe alineamiento."
      />

      <fieldset className="grid gap-3 border border-stone-light p-3 md:grid-cols-2">
        <legend className="px-1 font-heading text-sm text-gold">Competencias</legend>
        <label className="field">
          <span>Armas</span>
          <select className="input" name="weapon_mode" value={weaponMode} onChange={(e) => setWeaponMode(e.target.value)}>
            <option value="all">Cualquiera</option>
            <option value="none">Ninguna</option>
            <option value="list">Lista / etiquetas</option>
          </select>
        </label>
        <label className="field">
          <span>Armadura</span>
          <select className="input" name="armor_mode" value={armorMode} onChange={(e) => setArmorMode(e.target.value)}>
            <option value="all">Cualquiera</option>
            <option value="none">Ninguna</option>
            <option value="list">Lista / etiquetas</option>
          </select>
        </label>
        {weaponMode === "list" && (
          <>
            <TagChipsEditor name="weapon_tags" label="Etiquetas de arma" defaultTags={defaults.weaponTags} suggestions={["2h", "distancia", "municion", "metal"]} />
            <LineListEditor name="weapons" label="Armas (texto libre)" defaultLines={defaults.weapons} placeholder="Espadas largas…" hint="Una por línea; opcional junto a etiquetas." />
          </>
        )}
        {armorMode === "list" && (
          <>
            <TagChipsEditor name="armor_tags" label="Etiquetas de armadura" defaultTags={defaults.armorTags} suggestions={["ligera", "media", "pesada", "escudo"]} />
            <LineListEditor name="armor" label="Armaduras (texto libre)" defaultLines={defaults.armor} placeholder="Cuero…" />
          </>
        )}
        {weaponMode !== "list" && (
          <>
            <input type="hidden" name="weapon_tags" value={defaults.weaponTags.join(", ")} />
            <input type="hidden" name="weapons" value={defaults.weapons.join("\n")} />
          </>
        )}
        {armorMode !== "list" && (
          <>
            <input type="hidden" name="armor_tags" value={defaults.armorTags.join(", ")} />
            <input type="hidden" name="armor" value={defaults.armor.join("\n")} />
          </>
        )}
      </fieldset>

      <fieldset className="grid gap-3 border border-stone-light p-3 md:grid-cols-2">
        <legend className="px-1 font-heading text-sm text-gold">Magia</legend>
        <TagChipsEditor
          name="spell_lists"
          label="Listas de conjuros"
          defaultTags={defaults.spellLists}
          suggestions={SPELL_SUGGESTIONS}
          hint="Vacío = sin conjuros de clase."
        />
        <label className="field">
          <span>Nivel de inicio de conjuros</span>
          <input
            className="input"
            type="number"
            name="spellcasting_start"
            min={1}
            defaultValue={optNum(defaults.spellcastingStartLevel)}
            placeholder="1"
          />
        </label>
      </fieldset>

      <LineListEditor
        name="xp_table"
        label="Tabla de XP (acumulada por nivel)"
        defaultLines={defaults.xpTable}
        numeric
        placeholder="0, 2000, 4000…"
        hint="Un valor por nivel, empezando en nivel 1 (suele ser 0)."
      />

      <LineListEditor
        name="features_text"
        label="Rasgos / habilidades (nivel 1 / base)"
        defaultLines={defaults.features}
        placeholder="Expulsar muertos | Expulsa o controla no-muertos según la tabla del clérigo."
        hint="Uno por línea. Formato «Título corto | Descripción larga» (el pipe separa). Se sincronizan a rule_features."
      />

      <LineListEditor
        name="progression_text"
        label="Progresión por nivel"
        defaultLines={defaults.progressionLines}
        placeholder="3: Conjuros nv.3 | Acceso a conjuros de nivel 3 de la lista de clérigo."
        hint="Una línea por hito: «nivel: Título | Descripción; Otro título | …». El nivel 1 usa la lista base si no se indica."
      />

      <label className="field">
        <span>Notas</span>
        <textarea className="input" name="notes" rows={3} defaultValue={defaults.notes} />
      </label>

      <label className="field">
        <span>Imagen URL</span>
        <input className="input" name="image_url" type="url" defaultValue={defaults.image_url} placeholder="https://…" />
      </label>
    </div>
  );
}

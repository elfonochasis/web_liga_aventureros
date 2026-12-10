"use client";

import { useMemo, useState } from "react";
import { CatalogMultiPicker, type CatalogOption } from "@/components/CatalogMultiPicker";
import { LineListEditor } from "@/components/LineListEditor";
import { TagChipsEditor } from "@/components/TagChipsEditor";

export type RuleSpeciesFormDefaults = {
  id: string;
  game_system: "aventuras" | "cronicas";
  name: string;
  size: string;
  movement: number | null;
  languages: string[];
  notes: string;
  image_url: string;
  traits: string[];
  skillNotes: string[];
  modifiers: Partial<Record<"str" | "dex" | "con" | "int" | "wis" | "cha", number>>;
  favoredClasses: string[];
  favoredAll: boolean;
};

const ATTRS = [
  ["str", "FUE"],
  ["dex", "DES"],
  ["con", "CON"],
  ["int", "INT"],
  ["wis", "SAB"],
  ["cha", "CAR"],
] as const;

const LANG_SUGGESTIONS = ["común", "élfico", "enano", "orco", "gnomo", "mediano", "goblin", "dracónico"];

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
 * Alta/edición visual de especies — sin JSON manual.
 */
export function RuleSpeciesForm({
  isNew,
  defaults,
  classesBySystem,
}: {
  isNew: boolean;
  defaults: RuleSpeciesFormDefaults;
  classesBySystem: { aventuras: CatalogOption[]; cronicas: CatalogOption[] };
}) {
  const [system, setSystem] = useState<"aventuras" | "cronicas">(defaults.game_system);
  const [name, setName] = useState(defaults.name);
  const [id, setId] = useState(defaults.id);
  const [idTouched, setIdTouched] = useState(!isNew);
  const [favoredAll, setFavoredAll] = useState(defaults.favoredAll);

  const classOptions = useMemo(
    () => (system === "cronicas" ? classesBySystem.cronicas : classesBySystem.aventuras),
    [system, classesBySystem],
  );

  const syncId = (nextName: string) => {
    setName(nextName);
    if (!isNew || idTouched) return;
    const prefix = system === "cronicas" ? "crm-species" : "ame-species";
    const slug = slugify(nextName);
    setId(slug ? `${prefix}-${slug}` : "");
  };

  return (
    <div className="flex flex-col gap-4">
      <input type="hidden" name="favored_all" value={favoredAll ? "1" : "0"} />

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
                setId(`${next === "cronicas" ? "crm-species" : "ame-species"}-${slugify(name)}`);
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

      <fieldset className="grid gap-3 border border-stone-light p-3 md:grid-cols-2">
        <legend className="px-1 font-heading text-sm text-gold">Físico</legend>
        <label className="field">
          <span>Tamaño</span>
          <select className="input" name="size" defaultValue={defaults.size || "mediano"}>
            <option value="pequeño">Pequeño</option>
            <option value="mediano">Mediano</option>
            <option value="grande">Grande</option>
          </select>
        </label>
        <label className="field">
          <span>Movimiento (m)</span>
          <input className="input" type="number" name="movement" min={0} defaultValue={optNum(defaults.movement)} />
        </label>
      </fieldset>

      <fieldset className="grid gap-3 border border-stone-light p-3 md:grid-cols-3">
        <legend className="px-1 font-heading text-sm text-gold">Modificadores de características</legend>
        {ATTRS.map(([key, label]) => (
          <label key={key} className="field">
            <span>{label}</span>
            <input
              className="input"
              type="number"
              name={`mod_${key}`}
              defaultValue={optNum(defaults.modifiers[key] ?? null)}
              placeholder="0"
            />
          </label>
        ))}
      </fieldset>

      <TagChipsEditor
        name="languages"
        label="Idiomas"
        defaultTags={defaults.languages}
        suggestions={LANG_SUGGESTIONS}
      />

      <fieldset className="grid gap-3 border border-stone-light p-3">
        <legend className="px-1 font-heading text-sm text-gold">Clases predilectas</legend>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={favoredAll}
            onChange={(e) => setFavoredAll(e.target.checked)}
          />
          <span>Todas las clases</span>
        </label>
        {!favoredAll && (
          <CatalogMultiPicker
            name="favored_classes"
            label="Clases predilectas"
            options={classOptions}
            defaultSelected={defaults.favoredClasses}
            emptyMeansAll={false}
            hint="Vacío = ninguna marcada (elige «Todas» arriba si aplica)."
          />
        )}
        {favoredAll && <input type="hidden" name="favored_classes" value="" />}
      </fieldset>

      <LineListEditor
        name="traits_text"
        label="Rasgos raciales"
        hint="Formato: Título corto | Descripción larga (el título va en la cabecera de la tarjeta)."
        defaultLines={defaults.traits}
        placeholder="Visión en la oscuridad | Ves en penumbra hasta 18 m…"
      />

      <LineListEditor
        name="skill_notes"
        label="Bonificadores de habilidad"
        hint="Opcional: Título | Detalle. Si no hay |, el texto se usa como título y descripción."
        defaultLines={defaults.skillNotes}
        placeholder="+1 Escuchar | Bonificación racial a Escuchar…"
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

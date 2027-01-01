"use client";

import { useMemo, useState } from "react";
import type { League } from "@/lib/types";
import { leagueStatusLabel } from "@/lib/format";
import { getBundle, getClasses, getSpecies, resolveGameSystem, type GameSystemId } from "@/lib/rules";
import type { LeagueRuleOptions } from "@/lib/rules/db";
import { CatalogMultiPicker } from "@/components/CatalogMultiPicker";
import { RichEditor } from "@/components/RichEditor";

/** Valores por defecto para campos avanzados omitidos en el modo básico de creación. */
export function LeagueFormHiddenDefaults({ league }: { league?: Partial<League> }) {
  const methods = league?.attr_methods?.length ? league.attr_methods : ["3d6", "4d6"];
  const chk = (on?: boolean) => (on ? "1" : "");
  return (
    <>
      <input type="hidden" name="tagline" value={league?.tagline ?? ""} />
      <input type="hidden" name="registration_closes_on" value={league?.registration_closes_on ?? ""} />
      <input type="hidden" name="periodicity" value={league?.periodicity ?? ""} />
      <input type="hidden" name="max_groups" value={league?.max_groups ?? ""} />
      <input type="hidden" name="min_heroes_per_group" value={league?.min_heroes_per_group ?? ""} />
      <input type="hidden" name="max_heroes_per_group" value={league?.max_heroes_per_group ?? ""} />
      <input type="hidden" name="allow_late_join" value={chk(league?.allow_late_join)} />
      <input
        type="hidden"
        name="require_validated_heroes"
        value={chk(league?.require_validated_heroes !== false)}
      />
      <input type="hidden" name="allow_external_heroes" value={chk(league?.allow_external_heroes)} />
      <input type="hidden" name="allowed_class_ids" value={(league?.allowed_class_ids ?? []).join(",")} />
      <input type="hidden" name="allowed_species_ids" value={(league?.allowed_species_ids ?? []).join(",")} />
      <input type="hidden" name="allowed_alignments" value={(league?.allowed_alignments ?? []).join(",")} />
      {methods.map((m) => (
        <input key={m} type="hidden" name="attr_methods" value={m} />
      ))}
      <input type="hidden" name="banner_url" value={league?.banner_url ?? ""} />
      <input type="hidden" name="description" value={league?.description ?? ""} />
      <input type="hidden" name="rules" value={league?.rules ?? ""} />
      <input type="hidden" name="hero_creation_guidelines" value={league?.hero_creation_guidelines ?? ""} />
      <input type="hidden" name="prizes" value={league?.prizes ?? ""} />
      <input type="hidden" name="scoring_notes" value={league?.scoring_notes ?? ""} />
      <input type="hidden" name="points_per_enemy" value={league?.points_per_enemy ?? 1} />
      <input type="hidden" name="points_per_gold" value={league?.points_per_gold ?? 0.01} />
      <input type="hidden" name="points_per_xp" value={league?.points_per_xp ?? 0.01} />
      <input type="hidden" name="points_per_mission" value={league?.points_per_mission ?? 10} />
      <input type="hidden" name="death_penalty" value={league?.death_penalty ?? 25} />
      <input type="hidden" name="shop_enabled" value={chk(league?.shop_enabled)} />
      <input type="hidden" name="shop_buy_rate" value={league?.shop_buy_rate ?? 1} />
      <input type="hidden" name="shop_sell_rate" value={league?.shop_sell_rate ?? 0.5} />
      <input type="hidden" name="shop_buy_variance_pct" value={league?.shop_buy_variance_pct ?? 10} />
      <input type="hidden" name="shop_sell_variance_pct" value={league?.shop_sell_variance_pct ?? 10} />
    </>
  );
}

/** Campos mínimos para convocar una liga rápidamente. */
export function LeagueFormBasicFields({ league }: { league?: Partial<League> }) {
  const initialSystem = resolveGameSystem(league?.game_system);
  const [system, setSystem] = useState<GameSystemId>(initialSystem);

  return (
    <div className="grid gap-5 md:grid-cols-2">
      <label className="field md:col-span-2">
        <span>Nombre</span>
        <input className="input" name="name" required defaultValue={league?.name ?? ""} />
      </label>
      <label className="field">
        <span>Sistema de juego</span>
        <select
          className="input"
          name="game_system"
          value={system}
          onChange={(e) => setSystem(resolveGameSystem(e.target.value))}
        >
          <option value="aventuras">Aventuras en la Marca del Este</option>
          <option value="cronicas">Crónicas de la Marca del Este</option>
        </select>
      </label>
      <label className="field">
        <span>Formato</span>
        <select className="input" name="format" defaultValue={league?.format ?? "temporada"}>
          <option value="temporada">Temporada (varias misiones)</option>
          <option value="oneshot">One-shot (una sola misión)</option>
        </select>
      </label>
      <label className="field">
        <span>Estado</span>
        <select className="input" name="status" defaultValue={league?.status ?? "borrador"}>
          {Object.entries(leagueStatusLabel).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <small>«En preparación» solo lo ve la organización.</small>
      </label>
      <label className="field">
        <span>Inicio</span>
        <input className="input" type="date" name="starts_on" defaultValue={league?.starts_on ?? ""} />
      </label>
      <label className="field">
        <span>Fin</span>
        <input className="input" type="date" name="ends_on" defaultValue={league?.ends_on ?? ""} />
      </label>
      <label className="field">
        <span>Nivel de entrada</span>
        <input
          className="input"
          type="number"
          min={1}
          name="starting_level"
          defaultValue={league?.starting_level ?? 1}
        />
      </label>
      <label className="field">
        <span>Nivel máximo</span>
        <input className="input" type="number" min={1} name="max_level" defaultValue={league?.max_level ?? 10} />
      </label>
      <label className="field md:col-span-2">
        <span>Equipo inicial</span>
        <select className="input" name="equipment_mode" defaultValue={league?.equipment_mode ?? "free"}>
          <option value="free">Compra libre (oro de clase)</option>
          <option value="packs">Solo packs de la liga</option>
        </select>
      </label>
    </div>
  );
}

/** Formulario completo de liga: formato, cupos, reglas y puntuación. */
export function LeagueFormFields({
  league,
  mode = "full",
  ruleOptions,
}: {
  league?: Partial<League>;
  /** Catálogo de la BD (lo pasa la página). Sin él, el navegador usaría la copia estática y no cuadraría con el servidor. */
  ruleOptions?: LeagueRuleOptions;
  /** preset: omite nombre/slug/lema/banner (van en la fila del preset). */
  mode?: "full" | "preset";
}) {
  const initialSystem = resolveGameSystem(league?.game_system);
  const [system, setSystem] = useState<GameSystemId>(initialSystem);

  const classOptions = useMemo(
    () => ruleOptions?.[system].classes ?? getClasses(system).map((c) => ({ id: c.id, label: c.name })),
    [system, ruleOptions],
  );
  const speciesOptions = useMemo(
    () => ruleOptions?.[system].species ?? getSpecies(system).map((s) => ({ id: s.id, label: s.name })),
    [system, ruleOptions],
  );
  const alignmentOptions = useMemo(
    () => (ruleOptions?.[system].alignments ?? getBundle(system).alignments).map((a) => ({ id: a, label: a })),
    [system, ruleOptions],
  );

  const selectedMethods = league?.attr_methods?.length ? league.attr_methods : ["3d6", "4d6"];

  const showIdentity = mode === "full";

  return (
    <div className="grid gap-5 md:grid-cols-2">
      {showIdentity && (
        <>
          <label className="field">
            <span>Nombre</span>
            <input className="input" name="name" required defaultValue={league?.name ?? ""} />
          </label>
          <label className="field">
            <span>Identificador URL (slug)</span>
            <input className="input" name="slug" defaultValue={league?.slug ?? ""} placeholder="se genera desde el nombre" />
          </label>
          <label className="field md:col-span-2">
            <span>Lema</span>
            <input className="input" name="tagline" defaultValue={league?.tagline ?? ""} />
          </label>
        </>
      )}
      <label className="field">
        <span>Estado</span>
        <select className="input" name="status" defaultValue={league?.status ?? "borrador"}>
          {Object.entries(leagueStatusLabel).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <small>«En preparación» solo lo ve la organización.</small>
      </label>
      <label className="field">
        <span>Formato</span>
        <select className="input" name="format" defaultValue={league?.format ?? "temporada"}>
          <option value="temporada">Temporada (varias misiones)</option>
          <option value="oneshot">One-shot (una sola misión)</option>
        </select>
        <small>One-shot: la liga se resuelve con una misión.</small>
      </label>
      <label className="field">
        <span>Sistema de juego</span>
        <select
          className="input"
          name="game_system"
          value={system}
          onChange={(e) => setSystem(resolveGameSystem(e.target.value))}
        >
          <option value="aventuras">Aventuras en la Marca del Este</option>
          <option value="cronicas">Crónicas de la Marca del Este</option>
        </select>
        <small>Determina clases, especies, alineamientos y catálogos al forjar héroes.</small>
      </label>
      <label className="field">
        <span>Inicio</span>
        <input className="input" type="date" name="starts_on" defaultValue={league?.starts_on ?? ""} />
      </label>
      <label className="field">
        <span>Fin</span>
        <input className="input" type="date" name="ends_on" defaultValue={league?.ends_on ?? ""} />
      </label>
      <label className="field">
        <span>Cierre de inscripción</span>
        <input
          className="input"
          type="date"
          name="registration_closes_on"
          defaultValue={league?.registration_closes_on ?? ""}
        />
      </label>
      <label className="field">
        <span>Periodicidad</span>
        <input
          className="input"
          name="periodicity"
          defaultValue={league?.periodicity ?? ""}
          placeholder="Una misión cada dos semanas"
        />
      </label>
      <label className="field">
        <span>Nivel de entrada</span>
        <input
          className="input"
          type="number"
          min={1}
          name="starting_level"
          defaultValue={league?.starting_level ?? 1}
        />
        <small>Nivel al forjar héroes para esta liga.</small>
      </label>
      <label className="field">
        <span>Nivel máximo</span>
        <input className="input" type="number" min={1} name="max_level" defaultValue={league?.max_level ?? 10} />
      </label>
      <label className="field">
        <span>Máx. compañías</span>
        <input
          className="input"
          type="number"
          min={1}
          name="max_groups"
          defaultValue={league?.max_groups ?? ""}
          placeholder="Sin límite"
        />
      </label>
      <label className="field">
        <span>Mín. héroes / mesa</span>
        <input
          className="input"
          type="number"
          min={1}
          name="min_heroes_per_group"
          defaultValue={league?.min_heroes_per_group ?? ""}
        />
      </label>
      <label className="field">
        <span>Máx. héroes / mesa</span>
        <input
          className="input"
          type="number"
          min={1}
          name="max_heroes_per_group"
          defaultValue={league?.max_heroes_per_group ?? ""}
        />
      </label>
      <label className="field flex items-center gap-2 md:col-span-2">
        <input type="checkbox" name="allow_late_join" value="1" defaultChecked={!!league?.allow_late_join} />
        <span>Permitir altas tardías tras el cierre de inscripción</span>
      </label>
      <label className="field flex items-center gap-2 md:col-span-2">
        <input
          type="checkbox"
          name="require_validated_heroes"
          value="1"
          defaultChecked={league?.require_validated_heroes !== false}
        />
        <span>Exigir héroes validados para jugar</span>
      </label>

      <fieldset className="grid gap-4 border border-gold-dark/50 p-4 md:col-span-2 md:grid-cols-2">
        <legend className="label px-2">Forja de héroes ({system === "cronicas" ? "Crónicas" : "Aventuras"})</legend>
        <label className="field flex items-center gap-2 md:col-span-2">
          <input
            type="checkbox"
            name="allow_external_heroes"
            value="1"
            defaultChecked={!!league?.allow_external_heroes}
          />
          <span>Permitir héroes de fuera / otras ligas</span>
        </label>
        <label className="field">
          <span>Equipo inicial</span>
          <select className="input" name="equipment_mode" defaultValue={league?.equipment_mode ?? "free"}>
            <option value="free">Compra libre (oro de clase)</option>
            <option value="packs">Solo packs de la liga</option>
          </select>
        </label>
        <label className="field">
          <span>Métodos de atributos</span>
          <div className="mt-1 flex flex-wrap gap-4">
            {(["3d6", "4d6"] as const).map((m) => (
              <label key={m} className="flex items-center gap-2 text-sm text-bone">
                <input type="checkbox" name="attr_methods" value={m} defaultChecked={selectedMethods.includes(m)} />
                <strong>{m}</strong>
              </label>
            ))}
          </div>
          <small>Si no marcas ninguno, se permiten ambos.</small>
        </label>

        <CatalogMultiPicker
          key={`classes-${system}`}
          name="allowed_class_ids"
          label="Clases permitidas"
          options={classOptions}
          defaultSelected={league?.allowed_class_ids ?? []}
        />
        <CatalogMultiPicker
          key={`species-${system}`}
          name="allowed_species_ids"
          label="Especies permitidas"
          options={speciesOptions}
          defaultSelected={league?.allowed_species_ids ?? []}
        />
        <CatalogMultiPicker
          key={`align-${system}`}
          name="allowed_alignments"
          label="Alineamientos permitidos"
          options={alignmentOptions}
          defaultSelected={league?.allowed_alignments ?? []}
        />
      </fieldset>

      {showIdentity && (
        <label className="field md:col-span-2">
          <span>Imagen de estandarte (URL)</span>
          <input className="input" type="url" name="banner_url" defaultValue={league?.banner_url ?? ""} />
        </label>
      )}
      <label className="field md:col-span-2">
        <span>Descripción</span>
        <RichEditor name="description" defaultValue={league?.description ?? ""} placeholder="Presenta la liga: ambientación, tono, a quién va dirigida…" />
      </label>
      <label className="field md:col-span-2">
        <span>Reglas</span>
        <RichEditor name="rules" defaultValue={league?.rules ?? ""} placeholder="Reglas de la competición…" />
      </label>
      <label className="field md:col-span-2">
        <span>Pautas para crear héroes</span>
        <textarea
          className="input"
          name="hero_creation_guidelines"
          rows={6}
          defaultValue={league?.hero_creation_guidelines ?? ""}
        />
      </label>
      <label className="field md:col-span-2">
        <span>Premios</span>
        <RichEditor
          name="prizes"
          defaultValue={league?.prizes ?? ""}
          placeholder="Déjalo vacío si solo se compite por la gloria"
          compact
        />
      </label>
      <label className="field md:col-span-2">
        <span>Notas de puntuación (públicas)</span>
        <textarea
          className="input"
          name="scoring_notes"
          rows={3}
          defaultValue={league?.scoring_notes ?? ""}
          placeholder="Cómo se interpretan los pesos en esta liga…"
        />
      </label>
      <fieldset className="grid grid-cols-2 gap-4 border border-gold-dark/50 p-4 md:col-span-2 md:grid-cols-5">
        <legend className="label px-2">Puntuación</legend>
        <label className="field">
          <span>Por enemigo</span>
          <input
            className="input"
            type="number"
            step="0.001"
            name="points_per_enemy"
            defaultValue={league?.points_per_enemy ?? 1}
          />
        </label>
        <label className="field">
          <span>Por mo de oro</span>
          <input
            className="input"
            type="number"
            step="0.001"
            name="points_per_gold"
            defaultValue={league?.points_per_gold ?? 0.01}
          />
        </label>
        <label className="field">
          <span>Por PX</span>
          <input
            className="input"
            type="number"
            step="0.001"
            name="points_per_xp"
            defaultValue={league?.points_per_xp ?? 0.01}
          />
        </label>
        <label className="field">
          <span>Por misión</span>
          <input
            className="input"
            type="number"
            step="0.1"
            name="points_per_mission"
            defaultValue={league?.points_per_mission ?? 10}
          />
        </label>
        <label className="field">
          <span>Penaliz. por caído</span>
          <input
            className="input"
            type="number"
            step="0.1"
            name="death_penalty"
            defaultValue={league?.death_penalty ?? 25}
          />
        </label>
      </fieldset>
      <fieldset className="grid gap-4 border border-gold-dark/50 p-4 md:col-span-2 md:grid-cols-3">
        <legend className="label px-2">Tienda de la liga</legend>
        <label className="field flex items-center gap-2 md:col-span-3">
          <input type="checkbox" name="shop_enabled" value="1" defaultChecked={!!league?.shop_enabled} />
          <span>Activar mercado compartido de la liga</span>
        </label>
        <label className="field">
          <span>Multiplicador compra</span>
          <input
            className="input"
            type="number"
            step="0.01"
            name="shop_buy_rate"
            defaultValue={league?.shop_buy_rate ?? 1}
          />
        </label>
        <label className="field">
          <span>Multiplicador venta</span>
          <input
            className="input"
            type="number"
            step="0.01"
            name="shop_sell_rate"
            defaultValue={league?.shop_sell_rate ?? 0.5}
          />
          <small>Debe ser menor que la compra.</small>
        </label>
        <label className="field">
          <span>Variación compra %</span>
          <input
            className="input"
            type="number"
            step="1"
            name="shop_buy_variance_pct"
            defaultValue={league?.shop_buy_variance_pct ?? 10}
          />
        </label>
        <label className="field">
          <span>Variación venta %</span>
          <input
            className="input"
            type="number"
            step="1"
            name="shop_sell_variance_pct"
            defaultValue={league?.shop_sell_variance_pct ?? 10}
          />
        </label>
      </fieldset>
    </div>
  );
}

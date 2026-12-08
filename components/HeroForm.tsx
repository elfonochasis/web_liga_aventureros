import type { Hero } from "@/lib/types";
import { getBundle, resolveGameSystem } from "@/lib/rules";

/** Campos de ficha (edición). La creación usa HeroWizard. */
export function HeroFormFields({ hero, groups }: { hero?: Partial<Hero>; groups: { id: string; name: string }[] }) {
  const system = resolveGameSystem(hero?.game_system);
  const bundle = getBundle(system);

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <input type="hidden" name="game_system" value={system} />
      <label className="field md:col-span-2">
        <span>Nombre</span>
        <input className="input" name="name" required maxLength={80} defaultValue={hero?.name ?? ""} />
      </label>
      <label className="field">
        <span>Sistema</span>
        <p className="system-seal">{bundle.label}</p>
        <small>El sistema se fija al forjar; no se cambia aquí.</small>
      </label>
      <label className="field">
        <span>Linaje / Especie</span>
        <input className="input" name="ancestry" maxLength={60} defaultValue={hero?.ancestry ?? ""} />
      </label>
      <label className="field">
        <span>Clase</span>
        <input className="input" name="class" maxLength={60} defaultValue={hero?.class ?? ""} />
      </label>
      <label className="field">
        <span>Alineamiento</span>
        <input className="input" name="alignment" maxLength={40} defaultValue={hero?.alignment ?? ""} />
      </label>
      <label className="field">
        <span>Deidad</span>
        <input className="input" name="deity" maxLength={80} defaultValue={hero?.deity ?? ""} />
      </label>
      <label className="field">
        <span>Compañía</span>
        <select className="input" name="group_id" defaultValue={hero?.group_id ?? ""}>
          <option value="">— Errante (sin compañía) —</option>
          {groups.map((g) => (
            <option key={g.id} value={g.id}>{g.name}</option>
          ))}
        </select>
      </label>
      {(["str", "dex", "con", "int", "wis", "cha"] as const).map((k) => (
        <label key={k} className="field">
          <span>{k === "str" ? "FUE" : k === "dex" ? "DES" : k === "con" ? "CON" : k === "int" ? "INT" : k === "wis" ? "SAB" : "CAR"}</span>
          <input
            className="input"
            type="number"
            min={1}
            max={25}
            name={`attr_${k}`}
            defaultValue={hero?.[`attr_${k}`] ?? 10}
          />
        </label>
      ))}
      <label className="field">
        <span>PG actuales</span>
        <input className="input" type="number" min={0} name="hp" defaultValue={hero?.hp ?? 1} />
      </label>
      <label className="field">
        <span>PG máximos</span>
        <input className="input" type="number" min={0} name="hp_max" defaultValue={hero?.hp_max ?? 1} />
      </label>
      <label className="field">
        <span>CA</span>
        <input className="input" type="number" name="ac" defaultValue={hero?.ac ?? ""} />
      </label>
      <label className="field">
        <span>Oro (mo)</span>
        <input className="input" type="number" step="0.01" min={0} name="gold" defaultValue={hero?.gold ?? 0} />
      </label>
      <label className="field md:col-span-2">
        <span>URL del retrato</span>
        <input className="input" type="url" name="portrait_url" defaultValue={hero?.portrait_url ?? ""} />
      </label>
      <label className="field md:col-span-2">
        <span>Apariencia</span>
        <textarea className="input" name="appearance" rows={3} defaultValue={hero?.appearance ?? ""} />
      </label>
      <label className="field md:col-span-2">
        <span>Trasfondo</span>
        <textarea className="input" name="backstory" rows={5} defaultValue={hero?.backstory ?? ""} />
      </label>
    </div>
  );
}

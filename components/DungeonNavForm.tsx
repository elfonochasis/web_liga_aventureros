import { setDungeonNav } from "@/app/actions/dungeon-nav";
import { DUNGEON_NAV_OPTIONS, type DungeonNav } from "@/lib/dungeon-nav";

/** Ajuste de la navegación por la mazmorra. `compact` lo deja en una línea de botones (pie de página). */
export function DungeonNavForm({ current, compact = false }: { current: DungeonNav; compact?: boolean }) {
  if (compact) {
    return (
      <form action={setDungeonNav} className="dungeon-nav-form--compact">
        <span>Navegación por la mazmorra:</span>
        {DUNGEON_NAV_OPTIONS.map((o) => (
          <button key={o.value} type="submit" name="mode" value={o.value} aria-pressed={current === o.value} className="dungeon-nav-form__opt">
            {o.label}
          </button>
        ))}
      </form>
    );
  }
  return (
    <form action={setDungeonNav} className="flex flex-col gap-3">
      <fieldset className="flex flex-col gap-2">
        <legend className="label mb-1">Cómo se ve</legend>
        {DUNGEON_NAV_OPTIONS.map((o) => (
          <label key={o.value} className="field">
            <input type="radio" name="mode" value={o.value} defaultChecked={current === o.value} />
            <span>
              <strong>{o.label}</strong> — {o.hint}
            </span>
          </label>
        ))}
      </fieldset>
      <p className="text-sm text-muted-strong">Se guarda en este navegador.</p>
      <div>
        <button type="submit" className="btn">Guardar</button>
      </div>
    </form>
  );
}

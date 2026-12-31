"use client";

import { useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { allGameIconNames, isGameIconName } from "@/lib/rules/icons";
import type { GameIconName } from "@/lib/game-icons";

/**
 * Selector visual de iconos game-icons (set pixelizado del proyecto).
 */
export function GameIconPicker({
  name = "game_icon",
  label = "Icono",
  defaultValue = "",
}: {
  name?: string;
  label?: string;
  defaultValue?: string | null;
}) {
  const names = useMemo(() => allGameIconNames(), []);
  const initial = isGameIconName(defaultValue) ? defaultValue : "";
  const [selected, setSelected] = useState<string>(initial);
  const [q, setQ] = useState("");

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return names;
    return names.filter((n) => n.includes(needle));
  }, [names, q]);

  return (
    <div className="field md:col-span-2">
      <span>{label}</span>
      <input type="hidden" name={name} value={selected} />
      <div className="mb-2 flex flex-wrap items-center gap-2">
        {selected ? (
          <span className="inline-flex items-center gap-2 text-sm text-bone">
            <Icon name={selected as GameIconName} size={32} />
            {selected}
          </span>
        ) : (
          <span className="text-sm text-muted">Automático según tipo</span>
        )}
        {selected && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSelected("")}>
            Quitar
          </button>
        )}
      </div>
      <input
        className="input mb-2"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Buscar icono (game-icons)…"
        autoComplete="off"
      />
      <ul className="grid max-h-48 grid-cols-6 gap-1 overflow-y-auto border-2 border-stone-light bg-ink/[0.06] p-2 sm:grid-cols-8 md:grid-cols-10">
        {filtered.map((n) => (
          <li key={n}>
            <button
              type="button"
              className={`flex h-10 w-full items-center justify-center border ${
                selected === n ? "border-gold bg-gold/20" : "border-transparent hover:border-stone-light"
              }`}
              title={n}
              aria-label={n}
              onClick={() => setSelected(n)}
            >
              <Icon name={n} size={32} />
            </button>
          </li>
        ))}
      </ul>
      <small>Iconos de game-icons.net (CC BY 3.0), rasterizados al estilo de la Liga.</small>
    </div>
  );
}

"use client";

import { useMemo, useState } from "react";

export type CatalogOption = { id: string; label: string };

/**
 * Selector múltiple con búsqueda/autocompletado y listado filtrable.
 * Emite un hidden `name` con ids separados por coma (vacío = sin restricción).
 */
export function CatalogMultiPicker({
  name,
  label,
  options,
  defaultSelected = [],
  emptyMeansAll = true,
  hint,
}: {
  name: string;
  label: string;
  options: CatalogOption[];
  defaultSelected?: string[];
  emptyMeansAll?: boolean;
  hint?: string;
}) {
  const [selected, setSelected] = useState<string[]>(() =>
    defaultSelected.filter((id) => options.some((o) => o.id === id)),
  );
  const [query, setQuery] = useState("");

  const byId = useMemo(() => new Map(options.map((o) => [o.id, o])), [options]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return options.filter((o) => {
      if (!q) return true;
      return o.label.toLowerCase().includes(q) || o.id.toLowerCase().includes(q);
    });
  }, [options, query]);

  const toggle = (id: string) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const addFromQuery = () => {
    const q = query.trim().toLowerCase();
    if (!q) return;
    const match =
      options.find((o) => o.id.toLowerCase() === q) ||
      options.find((o) => o.label.toLowerCase() === q) ||
      filtered[0];
    if (match && !selected.includes(match.id)) {
      setSelected((prev) => [...prev, match.id]);
      setQuery("");
    }
  };

  return (
    <div className="field md:col-span-2">
      <span>{label}</span>
      <input type="hidden" name={name} value={selected.join(",")} />

      {selected.length > 0 && (
        <ul className="mb-2 flex flex-wrap gap-2" aria-label="Seleccionados">
          {selected.map((id) => (
            <li key={id}>
              <button
                type="button"
                className="badge badge-gold"
                onClick={() => toggle(id)}
                title="Quitar"
              >
                {byId.get(id)?.label ?? id} ×
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap gap-2">
        <input
          className="input min-w-[12rem] flex-1"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addFromQuery();
            }
          }}
          placeholder="Buscar o escribir para filtrar…"
          autoComplete="off"
          list={`${name}-suggest`}
        />
        <datalist id={`${name}-suggest`}>
          {filtered.slice(0, 40).map((o) => (
            <option key={o.id} value={o.label} />
          ))}
        </datalist>
        <button type="button" className="btn btn-ghost btn-sm" onClick={addFromQuery}>
          Añadir
        </button>
        {selected.length > 0 && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSelected([])}>
            Limpiar
          </button>
        )}
      </div>

      <div
        className="mt-2 max-h-48 overflow-y-auto border-2 border-stone-light bg-ink/[0.06] p-2"
        role="group"
        aria-label={`Listado de ${label.toLowerCase()}`}
      >
        {filtered.length === 0 ? (
          <p className="text-sm text-muted">Ninguna coincidencia.</p>
        ) : (
          <ul className="flex flex-col gap-1">
            {filtered.map((o) => {
              const on = selected.includes(o.id);
              return (
                <li key={o.id}>
                  <label className="flex cursor-pointer items-center gap-2 px-1 py-1 text-sm hover:bg-stone-light/20">
                    <input type="checkbox" checked={on} onChange={() => toggle(o.id)} />
                    <strong className="text-bone">{o.label}</strong>
                    <span className="text-muted">{o.id}</span>
                  </label>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <small>
        {hint ??
          (emptyMeansAll
            ? "Vacío = se permiten todas. Marca solo las que quieras restringir."
            : "Selecciona al menos una opción.")}
      </small>
    </div>
  );
}

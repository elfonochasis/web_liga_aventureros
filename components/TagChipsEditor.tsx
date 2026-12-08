"use client";

import { useState } from "react";

/**
 * Editor visual de etiquetas (chips). Emite hidden `name` CSV.
 */
export function TagChipsEditor({
  name,
  label = "Etiquetas",
  defaultTags = [],
  suggestions = [],
  hint = "Escribe y pulsa Añadir o Enter.",
}: {
  name: string;
  label?: string;
  defaultTags?: string[];
  suggestions?: string[];
  hint?: string;
}) {
  const [tags, setTags] = useState<string[]>(() => [...defaultTags]);
  const [query, setQuery] = useState("");

  const add = (raw?: string) => {
    const t = (raw ?? query).trim().toLowerCase();
    if (!t || tags.includes(t)) {
      setQuery("");
      return;
    }
    setTags((prev) => [...prev, t]);
    setQuery("");
  };

  return (
    <div className="field">
      <span>{label}</span>
      <input type="hidden" name={name} value={tags.join(", ")} />
      {tags.length > 0 && (
        <ul className="mb-2 flex flex-wrap gap-2" aria-label="Etiquetas">
          {tags.map((t) => (
            <li key={t}>
              <button type="button" className="badge badge-gold" onClick={() => setTags((p) => p.filter((x) => x !== t))}>
                {t} ×
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap gap-2">
        <input
          className="input min-w-[10rem] flex-1"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
          placeholder="p. ej. 2h, distancia, metal…"
          list={`${name}-suggest`}
          autoComplete="off"
        />
        <datalist id={`${name}-suggest`}>
          {suggestions
            .filter((s) => !tags.includes(s))
            .slice(0, 30)
            .map((s) => (
              <option key={s} value={s} />
            ))}
        </datalist>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => add()}>
          Añadir
        </button>
      </div>
      <small>{hint}</small>
    </div>
  );
}

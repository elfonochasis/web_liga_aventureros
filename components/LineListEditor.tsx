"use client";

import { useState } from "react";

/**
 * Lista visual de líneas (rasgos, notas, XP…). Emite hidden con un valor por línea.
 */
export function LineListEditor({
  name,
  label,
  defaultLines = [],
  placeholder = "Nueva entrada…",
  hint,
  numeric = false,
}: {
  name: string;
  label: string;
  defaultLines?: string[];
  placeholder?: string;
  hint?: string;
  numeric?: boolean;
}) {
  const [lines, setLines] = useState<string[]>(() => [...defaultLines]);
  const [draft, setDraft] = useState("");

  const add = () => {
    const t = draft.trim();
    if (!t) return;
    if (numeric && !Number.isFinite(Number(t))) return;
    setLines((prev) => [...prev, t]);
    setDraft("");
  };

  const move = (from: number, to: number) => {
    if (to < 0 || to >= lines.length) return;
    setLines((prev) => {
      const next = [...prev];
      const [row] = next.splice(from, 1);
      next.splice(to, 0, row);
      return next;
    });
  };

  return (
    <div className="field md:col-span-2">
      <span>{label}</span>
      <input type="hidden" name={name} value={lines.join("\n")} />
      {lines.length > 0 && (
        <ul className="mb-2 flex flex-col gap-1" aria-label={label}>
          {lines.map((line, i) => (
            <li
              key={`${line}-${i}`}
              className="flex flex-wrap items-center gap-2 border border-stone-light bg-ink/[0.04] px-2 py-1.5"
              draggable
              onDragStart={(e) => {
                e.dataTransfer.setData("text/plain", String(i));
                e.dataTransfer.effectAllowed = "move";
              }}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const from = Number(e.dataTransfer.getData("text/plain"));
                if (Number.isFinite(from)) move(from, i);
              }}
            >
              <span className="cursor-grab select-none text-muted" aria-hidden>
                ⋮⋮
              </span>
              <span className="min-w-0 flex-1 basis-48 text-sm text-bone">{line}</span>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => move(i, i - 1)} aria-label="Subir">
                ↑
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => move(i, i + 1)} aria-label="Bajar">
                ↓
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setLines((prev) => prev.filter((_, j) => j !== i))}
              >
                Quitar
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap gap-2">
        <input
          className="input min-w-[12rem] flex-1"
          value={draft}
          type={numeric ? "number" : "text"}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
          placeholder={placeholder}
        />
        <button type="button" className="btn btn-ghost btn-sm" onClick={add} disabled={!draft.trim()}>
          Añadir
        </button>
      </div>
      {hint && <small>{hint}</small>}
    </div>
  );
}

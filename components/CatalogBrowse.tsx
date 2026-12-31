"use client";

import { useMemo, useState } from "react";
import { inventoryKindText } from "@/lib/format";

export type CatalogBrowseItem = {
  id: string;
  name: string;
  kind: string;
  cost?: number | null;
};

const DRAG_MIME = "application/x-liga-catalog";

/** Payload serializado al arrastrar un objeto del catálogo. */
export function encodeCatalogDrag(item: CatalogBrowseItem): string {
  return JSON.stringify({ id: item.id, name: item.name, kind: item.kind, cost: item.cost ?? null });
}

export function decodeCatalogDrag(raw: string | undefined | null): CatalogBrowseItem | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Record<string, unknown>;
    if (typeof v.id !== "string" || typeof v.name !== "string") return null;
    return {
      id: v.id,
      name: v.name,
      kind: typeof v.kind === "string" ? v.kind : "gear",
      cost: typeof v.cost === "number" ? v.cost : null,
    };
  } catch {
    return null;
  }
}

export { DRAG_MIME };

const KIND_FILTERS = ["", "weapon", "armor", "shield", "gear", "magic"] as const;

/**
 * Bandeja visual del catálogo de reglas: búsqueda, filtro por tipo,
 * clic para añadir y drag hacia zonas de drop.
 */
export function CatalogBrowse({
  items,
  onAdd,
  title = "Catálogo",
  hint = "Arrastra al panel o pulsa +",
}: {
  items: CatalogBrowseItem[];
  onAdd: (item: CatalogBrowseItem) => void;
  title?: string;
  hint?: string;
}) {
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<string>("");

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return items.filter((it) => {
      if (kind && it.kind !== kind) return false;
      if (!needle) return true;
      return (
        it.name.toLowerCase().includes(needle) ||
        it.id.toLowerCase().includes(needle) ||
        inventoryKindText(it.kind).toLowerCase().includes(needle)
      );
    });
  }, [items, q, kind]);

  return (
    <div className="flex flex-col gap-2 border-2 border-stone-light bg-ink/[0.04] p-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-heading text-sm text-gold">{title}</p>
        <small className="text-muted">{hint}</small>
      </div>
      <div className="flex flex-wrap gap-2">
        <input
          className="input min-w-[10rem] flex-1"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar objeto…"
          autoComplete="off"
        />
        <select className="input w-auto" value={kind} onChange={(e) => setKind(e.target.value)} aria-label="Tipo">
          {KIND_FILTERS.map((k) => (
            <option key={k || "all"} value={k}>
              {k ? inventoryKindText(k) : "Todos"}
            </option>
          ))}
        </select>
      </div>
      <ul className="max-h-64 overflow-y-auto" role="list">
        {filtered.length === 0 && <li className="px-1 py-2 text-sm text-muted">Sin coincidencias.</li>}
        {filtered.map((it) => (
          <li
            key={it.id}
            draggable
            onDragStart={(e) => {
              e.dataTransfer.setData(DRAG_MIME, encodeCatalogDrag(it));
              e.dataTransfer.setData("text/plain", it.name);
              e.dataTransfer.effectAllowed = "copy";
            }}
            className="group flex cursor-grab items-center gap-2 border-b border-stone-light/40 px-1 py-1.5 active:cursor-grabbing"
          >
            <span className="select-none text-muted" aria-hidden>
              ⋮⋮
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm leading-snug text-bone">{it.name}</p>
              <p className="text-xs text-muted">
                {inventoryKindText(it.kind)}
                {it.cost != null ? ` · ${it.cost} mo` : ""}
              </p>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm opacity-80 group-hover:opacity-100"
              onClick={() => onAdd(it)}
              aria-label={`Añadir ${it.name}`}
            >
              +
            </button>
          </li>
        ))}
      </ul>
      <small className="text-muted">{filtered.length} / {items.length}</small>
    </div>
  );
}

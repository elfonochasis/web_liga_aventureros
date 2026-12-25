"use client";

/**
 * Alta de inventario con búsqueda: cada resultado añade el objeto con un toque.
 */
import { useMemo, useState } from "react";
import { addInventoryItem } from "@/app/jugador/actions";
import { inventoryKindText } from "@/lib/format";

export type CatalogAddOption = { id: string; name: string; kind: string };

const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export function CatalogAddSearch({ heroId, items }: { heroId: string; items: CatalogAddOption[] }) {
  const [q, setQ] = useState("");
  const filtered = useMemo(() => {
    const needle = fold(q.trim());
    if (!needle) return [];
    return items.filter((i) => i.kind !== "custom" && fold(i.name).includes(needle)).slice(0, 40);
  }, [items, q]);

  return (
    <form action={addInventoryItem} className="flex flex-col gap-3">
      <input type="hidden" name="hero_id" value={heroId} />
      <label className="field">
        <span>Añadir del catálogo</span>
        <input
          className="input"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Daga, cuero, antorcha…"
          autoComplete="off"
        />
      </label>
      {q.trim() ? (
        <ul className="catalog-add-list max-h-64 overflow-auto">
          {filtered.map((i) => (
            <li key={i.id}>
              {/* El botón de envío lleva el id: un toque y el objeto va a la mochila. */}
              <button type="submit" name="catalog_id" value={i.id} className="catalog-add-list__item">
                <span className="text-bone">{i.name}</span>
                <span className="text-sm text-muted-strong">{inventoryKindText(i.kind)}</span>
                <span className="catalog-add-list__plus" aria-hidden>
                  +
                </span>
              </button>
            </li>
          ))}
          {filtered.length === 0 && <li className="text-sm text-muted-strong">Nada coincide.</li>}
        </ul>
      ) : null}
    </form>
  );
}

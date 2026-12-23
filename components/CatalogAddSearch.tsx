"use client";

/**
 * Alta de inventario con búsqueda, en lugar del select masivo del catálogo.
 */
import { useMemo, useState } from "react";
import { addInventoryItem } from "@/app/jugador/actions";
import { SubmitButton } from "@/components/SubmitButton";
import { inventoryKindText } from "@/lib/format";

export type CatalogAddOption = { id: string; name: string; kind: string };

export function CatalogAddSearch({
  heroId,
  items,
}: {
  heroId: string;
  items: CatalogAddOption[];
}) {
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState("");
  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return [];
    return items
      .filter((i) => i.name.toLowerCase().includes(needle) || i.kind.includes(needle))
      .slice(0, 40);
  }, [items, q]);
  const chosen = items.find((i) => i.id === picked);

  return (
    <form action={addInventoryItem} className="flex flex-col gap-3">
      <input type="hidden" name="hero_id" value={heroId} />
      <input type="hidden" name="catalog_id" value={picked} />
      <label className="field">
        <span>Buscar en el catálogo</span>
        <input
          className="input"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Daga, cuero, antorcha…"
          autoComplete="off"
        />
      </label>
      <ul className="catalog-add-list max-h-48 overflow-auto">
        {filtered.map((i) => (
          <li key={i.id}>
            <button
              type="button"
              className={`btn btn-sm w-full ${picked === i.id ? "btn-blood" : "btn-ghost"}`}
              onClick={() => setPicked(i.id)}
            >
              {i.name} · {inventoryKindText(i.kind)}
            </button>
          </li>
        ))}
        {q.trim() && filtered.length === 0 && <li className="text-sm text-muted">Nada coincide.</li>}
        {!q.trim() && <li className="text-sm text-muted">Escribe para buscar en el catálogo.</li>}
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted">{chosen ? `Elegido: ${chosen.name}` : "Elige un objeto de la lista."}</p>
        <SubmitButton className="btn-sm" disabled={!picked}>
          Añadir
        </SubmitButton>
      </div>
    </form>
  );
}

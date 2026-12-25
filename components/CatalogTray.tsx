"use client";

/**
 * Bandeja del catálogo en la vista clásica: buscar, filtrar por tipo y
 * arrastrar al muñeco o a la mochila (ratón o dedo), o pulsar + para guardarlo en la mochila.
 */
import { useMemo, useState, type DragEvent, type PointerEvent as ReactPointerEvent } from "react";
import { RuleGlyph } from "@/components/RuleCard";
import { inventoryKindText } from "@/lib/format";
import type { CatalogItem } from "@/lib/rules";

const KINDS = [
  { id: "", label: "Todo" },
  { id: "weapon", label: "Armas" },
  { id: "armor", label: "Armaduras" },
  { id: "gear", label: "Pertrechos" },
  { id: "magic", label: "Mágicos" },
] as const;

const SHOWN = 40;

export const CATALOG_DRAG_MIME = "application/x-liga-catalog";

const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export function CatalogTray({
  items,
  onAdd,
  onDragStart,
  onPointerDown,
  onTapBlocked,
  canUse,
}: {
  items: CatalogItem[];
  onAdd: (item: CatalogItem) => void;
  onDragStart: (item: CatalogItem) => (event: DragEvent) => void;
  onPointerDown: (item: CatalogItem) => (event: ReactPointerEvent) => void;
  /** true si el último gesto fue un arrastre: el clic que le sigue no debe añadir. */
  onTapBlocked: () => boolean;
  /** Si el héroe no puede usarlo, el motivo se ve antes de intentarlo. */
  canUse?: (item: CatalogItem) => string | null;
}) {
  const [q, setQ] = useState("");
  const [kind, setKind] = useState("");
  const filtered = useMemo(() => {
    const needle = fold(q.trim());
    return items.filter((it) => {
      if (it.kind === "custom") return false;
      // Los escudos se listan con las armaduras.
      if (kind && it.kind !== kind && !(kind === "armor" && it.kind === "shield")) return false;
      return !needle || fold(it.name).includes(needle);
    });
  }, [items, q, kind]);
  // Lo que el héroe puede usar va primero; lo vetado queda al final con su motivo.
  const sorted = useMemo(
    () => (canUse ? [...filtered].sort((a, b) => Number(!!canUse(a)) - Number(!!canUse(b))) : filtered),
    [filtered, canUse],
  );

  return (
    <section className="catalog-tray" aria-label="Catálogo de objetos">
      <div className="catalog-tray__head">
        <h3 className="label">Catálogo</h3>
        <p className="text-sm text-muted-strong">Pulsa + para guardarlo en la mochila, o arrástralo a un hueco del muñeco para equiparlo.</p>
      </div>
      <input
        className="input"
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Buscar: daga, cuero, antorcha…"
        aria-label="Buscar en el catálogo"
        autoComplete="off"
      />
      <div className="catalog-tray__kinds" role="group" aria-label="Tipo de objeto">
        {KINDS.map((k) => (
          <button
            key={k.id || "all"}
            type="button"
            className={`catalog-tray__kind${kind === k.id ? " is-active" : ""}`}
            aria-pressed={kind === k.id}
            onClick={() => setKind(k.id)}
          >
            {k.label}
          </button>
        ))}
      </div>
      <ul className="catalog-tray__list">
        {sorted.slice(0, SHOWN).map((it) => {
          const blocked = canUse?.(it) ?? null;
          return (
          <li key={it.id} className={`catalog-tray__row${blocked ? " is-blocked" : ""}`}>
            <span
              className="catalog-tray__grab"
              draggable={!blocked}
              onDragStart={blocked ? undefined : onDragStart(it)}
              onPointerDown={blocked ? undefined : onPointerDown(it)}
              title={`Arrastra ${it.name}`}
            >
              <RuleGlyph imageUrl={it.imageUrl} gameIcon={it.gameIcon} kind={it.kind} name={it.name} tags={it.tags} size={32} />
              <span className="min-w-0">
                <span className="catalog-tray__name">{it.name}</span>
                <span className="catalog-tray__meta tabular-nums">
                  {inventoryKindText(it.kind)}
                  {it.damage ? ` · ${it.damage}` : ""}
                  {it.acBonus ? ` · CA +${it.acBonus}` : ""}
                  {it.costGold != null ? ` · ${it.costGold} mo` : ""}
                </span>
                {blocked ? <span className="catalog-tray__why">{blocked}</span> : null}
              </span>
            </span>
            <button
              type="button"
              className="btn btn-ghost btn-sm catalog-tray__add"
              aria-label={blocked ? `${it.name}: ${blocked}` : `Añadir ${it.name} a la mochila`}
              disabled={!!blocked}
              onClick={() => {
                if (!onTapBlocked()) onAdd(it);
              }}
            >
              +
            </button>
          </li>
          );
        })}
        {filtered.length === 0 && <li className="px-1 py-3 text-sm text-muted-strong">Nada coincide con «{q}».</li>}
      </ul>
      {filtered.length > SHOWN && (
        <p className="text-sm text-muted-strong tabular-nums">
          {SHOWN} de {filtered.length}. Afina la búsqueda para ver el resto.
        </p>
      )}
    </section>
  );
}

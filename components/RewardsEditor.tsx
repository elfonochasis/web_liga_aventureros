"use client";

import { useState } from "react";
import {
  CatalogBrowse,
  DRAG_MIME,
  decodeCatalogDrag,
  type CatalogBrowseItem,
} from "@/components/CatalogBrowse";
import { inventoryKindText } from "@/lib/format";
import type { AdventureReward, AdventureRewardKind } from "@/lib/types";

type Row = AdventureReward & { _key: string };

function toRows(rewards: AdventureReward[]): Row[] {
  return rewards.map((r, i) => ({
    ...r,
    _key: `${r.kind}-${r.catalog_id ?? r.name ?? i}-${Math.random().toString(36).slice(2, 7)}`,
  }));
}

function kindLabel(kind: AdventureRewardKind): string {
  switch (kind) {
    case "gold":
      return "Oro";
    case "xp":
      return "PX";
    case "item":
      return "Objeto";
    default:
      return "Otro";
  }
}

/**
 * Editor visual de recompensas de variante: oro / PX / objetos del catálogo / notas.
 * Emite `rewards_json` oculto — sin editar JSON a mano.
 */
export function RewardsEditor({
  catalog,
  defaultRewards = [],
  name = "rewards_json",
}: {
  catalog: CatalogBrowseItem[];
  defaultRewards?: AdventureReward[];
  name?: string;
}) {
  const [rows, setRows] = useState<Row[]>(() => toRows(defaultRewards));
  const [showCatalog, setShowCatalog] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [reorderFrom, setReorderFrom] = useState<number | null>(null);
  const [otherText, setOtherText] = useState("");

  const payload = JSON.stringify(
    rows.map(({ kind, amount, catalog_id, name: n, qty, notes }) => ({
      kind,
      amount,
      catalog_id: catalog_id ?? null,
      name: n,
      qty,
      notes,
    })),
  );

  const push = (row: Omit<Row, "_key">) => {
    setRows((prev) => [...prev, { ...row, _key: `${row.kind}-${Date.now()}` }]);
  };

  const addCatalogItem = (item: CatalogBrowseItem) => {
    setRows((prev) => {
      const existing = prev.findIndex((r) => r.kind === "item" && r.catalog_id === item.id);
      if (existing >= 0) {
        return prev.map((r, i) =>
          i === existing ? { ...r, qty: (r.qty ?? 1) + 1 } : r,
        );
      }
      return [
        ...prev,
        {
          _key: `item-${item.id}-${Date.now()}`,
          kind: "item" as const,
          catalog_id: item.id,
          name: item.name,
          qty: 1,
        },
      ];
    });
    setShowCatalog(false);
  };

  const addOther = () => {
    const n = otherText.trim();
    if (!n) return;
    push({ kind: "other", name: n, notes: n });
    setOtherText("");
  };

  const move = (from: number, to: number) => {
    if (from === to || from < 0 || to < 0 || from >= rows.length || to >= rows.length) return;
    setRows((prev) => {
      const next = [...prev];
      const [row] = next.splice(from, 1);
      next.splice(to, 0, row);
      return next;
    });
  };

  return (
    <div className="md:col-span-2 flex flex-col gap-3">
      <input type="hidden" name={name} value={payload} />
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="label mb-0">Recompensas</span>
        <small className="text-muted">Arrastra, reordena o crea a medida — sin JSON</small>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => push({ kind: "gold", amount: 25 })}
        >
          + Oro
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => push({ kind: "xp", amount: 100 })}
        >
          + PX
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => setShowCatalog((v) => !v)}
        >
          {showCatalog ? "Cerrar catálogo" : "+ Objeto"}
        </button>
      </div>

      {showCatalog && (
        <div
          className={`rounded-none border-2 p-1 ${dragOver ? "border-gold" : "border-transparent"}`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            const item = decodeCatalogDrag(e.dataTransfer.getData(DRAG_MIME));
            if (item) addCatalogItem(item);
          }}
        >
          <CatalogBrowse
            items={catalog}
            onAdd={addCatalogItem}
            title="Elegir del catálogo"
            hint="Clic + o arrastra a la lista"
          />
        </div>
      )}

      <div
        className={`min-h-[4rem] border-2 border-dashed p-3 ${
          dragOver ? "border-gold bg-gold/10" : "border-gold-dark/40 bg-ink/[0.04]"
        }`}
        onDragOver={(e) => {
          if (e.dataTransfer.types.includes(DRAG_MIME)) {
            e.preventDefault();
            setDragOver(true);
          }
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          const item = decodeCatalogDrag(e.dataTransfer.getData(DRAG_MIME));
          if (item) {
            setShowCatalog(true);
            addCatalogItem(item);
          }
        }}
      >
        {rows.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted">
            Aún no hay recompensas. Usa los botones o suelta un objeto del catálogo.
          </p>
        ) : (
          <ul className="flex flex-col gap-2" role="list">
            {rows.map((row, index) => (
              <li
                key={row._key}
                draggable
                onDragStart={(e) => {
                  setReorderFrom(index);
                  e.dataTransfer.effectAllowed = "move";
                  e.dataTransfer.setData("text/plain", String(index));
                }}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  const cat = decodeCatalogDrag(e.dataTransfer.getData(DRAG_MIME));
                  if (cat) {
                    addCatalogItem(cat);
                    return;
                  }
                  const from = reorderFrom ?? Number(e.dataTransfer.getData("text/plain"));
                  move(from, index);
                  setReorderFrom(null);
                }}
                onDragEnd={() => setReorderFrom(null)}
                className="flex flex-wrap items-center gap-2 border border-stone-light bg-ink/[0.06] px-2 py-2"
              >
                <span className="cursor-grab select-none text-muted" aria-hidden>
                  ⋮⋮
                </span>
                <span className="badge badge-gold">{kindLabel(row.kind)}</span>

                {(row.kind === "gold" || row.kind === "xp") && (
                  <label className="flex items-center gap-1 text-sm">
                    <input
                      className="input w-24"
                      type="number"
                      min={0}
                      value={row.amount ?? 0}
                      onChange={(e) => {
                        const amount = Math.max(0, Math.round(Number(e.target.value)) || 0);
                        setRows((prev) => prev.map((r, i) => (i === index ? { ...r, amount } : r)));
                      }}
                      aria-label="Cantidad"
                    />
                    <span className="text-muted">{row.kind === "gold" ? "mo" : "PX"}</span>
                  </label>
                )}

                {row.kind === "item" && (
                  <>
                    <span className="min-w-0 flex-1 text-sm leading-snug text-bone">
                      {row.name}
                      {row.catalog_id ? (
                        <span className="ml-2 text-xs text-muted">
                          {inventoryKindText(
                            catalog.find((c) => c.id === row.catalog_id)?.kind ?? "gear",
                          )}
                        </span>
                      ) : (
                        <span className="ml-2 text-xs text-muted">a medida</span>
                      )}
                    </span>
                    <label className="flex items-center gap-1 text-xs text-muted">
                      ×
                      <input
                        className="input w-16"
                        type="number"
                        min={1}
                        value={row.qty ?? 1}
                        onChange={(e) => {
                          const qty = Math.max(1, Math.round(Number(e.target.value)) || 1);
                          setRows((prev) => prev.map((r, i) => (i === index ? { ...r, qty } : r)));
                        }}
                      />
                    </label>
                  </>
                )}

                {row.kind === "other" && (
                  <input
                    className="input min-w-[10rem] flex-1"
                    value={row.name ?? row.notes ?? ""}
                    onChange={(e) => {
                      const nameVal = e.target.value;
                      setRows((prev) =>
                        prev.map((r, i) =>
                          i === index ? { ...r, name: nameVal, notes: nameVal } : r,
                        ),
                      );
                    }}
                    placeholder="Descripción de la recompensa"
                  />
                )}

                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setRows((prev) => prev.filter((_, i) => i !== index))}
                >
                  Quitar
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex flex-wrap items-end gap-2">
        <label className="field min-w-[12rem] flex-1">
          <span>Recompensa a medida</span>
          <input
            className="input"
            value={otherText}
            onChange={(e) => setOtherText(e.target.value)}
            placeholder="Favor del gremio, título…"
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addOther();
              }
            }}
          />
        </label>
        <button type="button" className="btn btn-sm" onClick={addOther} disabled={!otherText.trim()}>
          Añadir
        </button>
      </div>
    </div>
  );
}

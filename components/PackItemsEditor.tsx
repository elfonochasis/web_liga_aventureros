"use client";

import { useState } from "react";
import {
  CatalogBrowse,
  DRAG_MIME,
  decodeCatalogDrag,
  type CatalogBrowseItem,
} from "@/components/CatalogBrowse";
import { inventoryKindText } from "@/lib/format";
import type { LeagueEquipmentPackItem } from "@/lib/types";

type Row = LeagueEquipmentPackItem & { _key: string };

function toRows(items: LeagueEquipmentPackItem[]): Row[] {
  return items.map((it, i) => ({
    ...it,
    qty: it.qty ?? 1,
    equipped: !!it.equipped,
    _key: `${it.catalog_id ?? it.name}-${i}-${Math.random().toString(36).slice(2, 7)}`,
  }));
}

const KINDS = ["weapon", "armor", "shield", "gear", "magic", "custom"] as const;

/**
 * Editor visual del contenido de un pack: catálogo + drop zone + objetos a medida.
 * Emite `items_json` oculto para el action de servidor (sin editar JSON a mano).
 */
export function PackItemsEditor({
  catalog,
  defaultItems = [],
  name = "items_json",
}: {
  catalog: CatalogBrowseItem[];
  defaultItems?: LeagueEquipmentPackItem[];
  name?: string;
}) {
  const [rows, setRows] = useState<Row[]>(() => toRows(defaultItems));
  const [dragOver, setDragOver] = useState(false);
  const [reorderFrom, setReorderFrom] = useState<number | null>(null);
  const [customName, setCustomName] = useState("");
  const [customKind, setCustomKind] = useState<string>("gear");
  const [customQty, setCustomQty] = useState(1);

  const payload = JSON.stringify(
    rows.map(({ catalog_id, name: n, kind, qty, equipped }) => ({
      catalog_id: catalog_id ?? null,
      name: n,
      kind,
      qty: qty ?? 1,
      equipped: !!equipped,
    })),
  );

  const addCatalog = (item: CatalogBrowseItem) => {
    setRows((prev) => {
      const existing = prev.findIndex((r) => r.catalog_id && r.catalog_id === item.id);
      if (existing >= 0) {
        return prev.map((r, i) =>
          i === existing ? { ...r, qty: (r.qty ?? 1) + 1 } : r,
        );
      }
      return [
        ...prev,
        {
          _key: `${item.id}-${Date.now()}`,
          catalog_id: item.id,
          name: item.name,
          kind: item.kind,
          qty: 1,
          equipped: item.kind === "weapon" || item.kind === "armor" || item.kind === "shield",
        },
      ];
    });
  };

  const addCustom = () => {
    const n = customName.trim();
    if (!n) return;
    setRows((prev) => [
      ...prev,
      {
        _key: `custom-${Date.now()}`,
        catalog_id: null,
        name: n,
        kind: customKind,
        qty: Math.max(1, Math.round(customQty) || 1),
        equipped: false,
      },
    ]);
    setCustomName("");
    setCustomQty(1);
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
    <div className="md:col-span-2 grid gap-3 md:grid-cols-2">
      <input type="hidden" name={name} value={payload} />

      <CatalogBrowse items={catalog} onAdd={addCatalog} title="Catálogo de equipo" />

      <div className="flex flex-col gap-3">
        <div
          className={`flex min-h-[12rem] flex-col gap-2 border-2 border-dashed p-3 transition-colors ${
            dragOver ? "border-gold bg-gold/10" : "border-gold-dark/50 bg-ink/[0.04]"
          }`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            const item = decodeCatalogDrag(e.dataTransfer.getData(DRAG_MIME));
            if (item) addCatalog(item);
          }}
        >
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-heading text-sm text-gold">Contenido del pack</p>
            <small className="text-muted">{rows.length} objeto{rows.length === 1 ? "" : "s"}</small>
          </div>

          {rows.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">
              Suelta aquí objetos del catálogo o créalos abajo.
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
                    const from =
                      reorderFrom ?? Number(e.dataTransfer.getData("text/plain"));
                    move(from, index);
                    setReorderFrom(null);
                    // También aceptar drop desde catálogo sobre una fila
                    const cat = decodeCatalogDrag(e.dataTransfer.getData(DRAG_MIME));
                    if (cat) addCatalog(cat);
                  }}
                  onDragEnd={() => setReorderFrom(null)}
                  className="flex flex-wrap items-center gap-2 border border-stone-light bg-ink/[0.06] px-2 py-2"
                >
                  <span className="cursor-grab select-none text-muted" aria-hidden title="Reordenar">
                    ⋮⋮
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm leading-snug text-bone">{row.name}</p>
                    <p className="text-xs text-muted">
                      {inventoryKindText(row.kind)}
                      {row.catalog_id ? "" : " · a medida"}
                    </p>
                  </div>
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
                      aria-label={`Cantidad de ${row.name}`}
                    />
                  </label>
                  <label className="flex items-center gap-1 text-xs text-muted">
                    <input
                      type="checkbox"
                      checked={!!row.equipped}
                      onChange={(e) => {
                        const equipped = e.target.checked;
                        setRows((prev) => prev.map((r, i) => (i === index ? { ...r, equipped } : r)));
                      }}
                    />
                    Equipado
                  </label>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setRows((prev) => prev.filter((_, i) => i !== index))}
                    aria-label={`Quitar ${row.name}`}
                  >
                    Quitar
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <fieldset className="border border-stone-light p-3">
          <legend className="px-1 font-heading text-sm text-gold">Objeto a medida</legend>
          <div className="flex flex-wrap items-end gap-2">
            <label className="field min-w-[10rem] flex-1">
              <span>Nombre</span>
              <input
                className="input"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="Antorcha de liga…"
              />
            </label>
            <label className="field w-36">
              <span>Tipo</span>
              <select className="input" value={customKind} onChange={(e) => setCustomKind(e.target.value)}>
                {KINDS.map((k) => (
                  <option key={k} value={k}>
                    {inventoryKindText(k)}
                  </option>
                ))}
              </select>
            </label>
            <label className="field w-20">
              <span>Cant.</span>
              <input
                className="input"
                type="number"
                min={1}
                value={customQty}
                onChange={(e) => setCustomQty(Number(e.target.value))}
              />
            </label>
            <button type="button" className="btn btn-sm" onClick={addCustom} disabled={!customName.trim()}>
              Crear
            </button>
          </div>
        </fieldset>
      </div>
    </div>
  );
}

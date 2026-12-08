"use client";

import { useState } from "react";
import { CatalogBrowse, type CatalogBrowseItem } from "@/components/CatalogBrowse";
import { SubmitButton } from "@/components/SubmitButton";
import { inventoryKindText } from "@/lib/format";

/**
 * Alta visual en la tienda de liga: elegir del catálogo (búsqueda / clic) + stock.
 */
export function ShopCatalogAdd({
  leagueId,
  catalog,
  action,
}: {
  leagueId: string;
  catalog: CatalogBrowseItem[];
  action: (fd: FormData) => void | Promise<void>;
}) {
  const [picked, setPicked] = useState<CatalogBrowseItem | null>(null);
  const [stock, setStock] = useState("");

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <CatalogBrowse
        items={catalog}
        onAdd={(item) => setPicked(item)}
        title="Catálogo de la liga"
        hint="Pulsa + para seleccionar"
      />
      <form action={action} className="flex flex-col gap-3 border border-gold-dark/40 p-3">
        <input type="hidden" name="league_id" value={leagueId} />
        <input type="hidden" name="catalog_item_id" value={picked?.id ?? ""} />
        <p className="font-heading text-sm text-gold">Selección</p>
        {picked ? (
          <p className="text-bone">
            <strong>{picked.name}</strong>
            <span className="ml-2 text-sm text-muted">
              {inventoryKindText(picked.kind)}
              {picked.cost != null ? ` · ${picked.cost} mo` : ""}
            </span>
          </p>
        ) : (
          <p className="text-sm text-muted">Elige un objeto del catálogo.</p>
        )}
        <label className="field max-w-[8rem]">
          <span>Stock</span>
          <input
            className="input"
            name="stock"
            type="number"
            min={0}
            placeholder="∞"
            value={stock}
            onChange={(e) => setStock(e.target.value)}
          />
        </label>
        <div>
          <SubmitButton disabled={!picked}>Añadir a la tienda</SubmitButton>
        </div>
      </form>
    </div>
  );
}

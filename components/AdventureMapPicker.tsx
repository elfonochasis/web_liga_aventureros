"use client";

import { useState } from "react";
import { WorldMap } from "@/components/WorldMap";

/** Campos ocultos + mapa clicable para situar una aventura. */
export function AdventureMapPicker({
  mapX,
  mapY,
  mapLabel,
}: {
  mapX?: number | null;
  mapY?: number | null;
  mapLabel?: string | null;
}) {
  const [coords, setCoords] = useState<{ x: number; y: number } | null>(
    mapX != null && mapY != null ? { x: Number(mapX), y: Number(mapY) } : null,
  );
  const [label, setLabel] = useState(mapLabel ?? "");

  return (
    <div className="md:col-span-6 flex flex-col gap-3">
      <input type="hidden" name="map_x" value={coords?.x ?? ""} />
      <input type="hidden" name="map_y" value={coords?.y ?? ""} />
      <label className="field">
        <span>Etiqueta en el mapa</span>
        <input className="input" name="map_label" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Valkiria, bosque de…" />
      </label>
      <WorldMap
        editable
        value={coords}
        onChange={setCoords}
        height={320}
        pins={
          coords
            ? []
            : []
        }
      />
      {coords && (
        <p className="text-sm text-muted">
          Posición: {coords.x}% · {coords.y}%{" "}
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setCoords(null)}>
            Quitar pin
          </button>
        </p>
      )}
    </div>
  );
}

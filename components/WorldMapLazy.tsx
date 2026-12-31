"use client";

import dynamic from "next/dynamic";
import type { MapPin } from "@/components/WorldMap";

/**
 * Carga diferida del mapa (imagen pesada + zoom).
 * Evita incluir el chunk en el first paint de páginas que lo muestran más abajo.
 */
const WorldMap = dynamic(
  () => import("@/components/WorldMap").then((m) => m.WorldMap),
  {
    ssr: false,
    loading: () => (
      <div
        className="flex min-h-[12rem] items-center justify-center border-2 border-stone-light bg-stone-light text-sm text-muted"
        role="status"
        aria-live="polite"
      >
        Desplegando el mapa de la Marca…
      </div>
    ),
  },
);

export function WorldMapLazy(props: {
  pins?: MapPin[];
  editable?: boolean;
  value?: { x: number; y: number } | null;
  onChange?: (coords: { x: number; y: number }) => void;
  height?: number;
  className?: string;
}) {
  return <WorldMap {...props} />;
}

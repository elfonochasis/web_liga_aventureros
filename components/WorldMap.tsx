"use client";

import { useCallback, useRef, useState } from "react";

export type MapPin = {
  id: string;
  x: number;
  y: number;
  label?: string | null;
  title?: string;
};

/** Mapa de La Marca: pins en % (0–100). Modo editable fija coords con un clic. */
export function WorldMap({
  pins = [],
  editable = false,
  value,
  onChange,
  height = 360,
  className = "",
}: {
  pins?: MapPin[];
  editable?: boolean;
  value?: { x: number; y: number } | null;
  onChange?: (coords: { x: number; y: number }) => void;
  height?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);

  const place = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!editable || !onChange || !ref.current) return;
      const rect = ref.current.getBoundingClientRect();
      const x = Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100));
      const y = Math.min(100, Math.max(0, ((e.clientY - rect.top) / rect.height) * 100));
      onChange({ x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 });
    },
    [editable, onChange],
  );

  const nudge = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (!editable || !onChange) return;
      const step = e.shiftKey ? 5 : 1;
      const cur = value ?? { x: 50, y: 50 };
      let { x, y } = cur;
      if (e.key === "ArrowLeft") x -= step;
      else if (e.key === "ArrowRight") x += step;
      else if (e.key === "ArrowUp") y -= step;
      else if (e.key === "ArrowDown") y += step;
      else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onChange({ x: Math.round(cur.x * 10) / 10, y: Math.round(cur.y * 10) / 10 });
        return;
      } else return;
      e.preventDefault();
      onChange({
        x: Math.round(Math.min(100, Math.max(0, x)) * 10) / 10,
        y: Math.round(Math.min(100, Math.max(0, y)) * 10) / 10,
      });
    },
    [editable, onChange, value],
  );

  const allPins: MapPin[] =
    value != null
      ? [{ id: "_draft", x: value.x, y: value.y, title: "Posición", label: "Aquí" }, ...pins.filter((p) => p.id !== "_draft")]
      : pins;

  const pinSummary = allPins
    .map((p) => p.title || p.label)
    .filter(Boolean)
    .join("; ");

  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          aria-label="Acercar mapa"
          onClick={() => setZoom((z) => Math.min(2.5, z + 0.25))}
        >
          +
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          aria-label="Alejar mapa"
          onClick={() => setZoom((z) => Math.max(1, z - 0.25))}
        >
          −
        </button>
        {editable && (
          <span className="text-sm text-muted">Clic o flechas en el mapa para situar la misión</span>
        )}
      </div>
      <div className="overflow-auto border-2 border-black bg-black" style={{ maxHeight: height }}>
        <div
          ref={ref}
          role={editable ? "button" : "img"}
          tabIndex={editable ? 0 : undefined}
          aria-label="Mapa de La Marca del Este"
          aria-describedby={pinSummary ? "world-map-pins" : undefined}
          className={`relative ${editable ? "cursor-crosshair" : ""}`}
          style={{
            width: `${zoom * 100}%`,
            minWidth: "100%",
            aspectRatio: "88 / 60",
          }}
          onClick={place}
          onKeyDown={nudge}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/maps/marca-del-este.jpg"
            alt="Mapa hexagonal de La Marca del Este"
            className="block h-auto w-full select-none"
            draggable={false}
            loading="lazy"
            decoding="async"
            style={{ imageRendering: "auto" }}
          />
          {allPins.map((p) => (
            <span
              key={p.id}
              title={p.title ?? p.label ?? ""}
              className="absolute z-10 -translate-x-1/2 -translate-y-full"
              style={{ left: `${p.x}%`, top: `${p.y}%` }}
            >
              <span className="block h-0 w-0 border-x-[7px] border-b-[12px] border-x-transparent border-b-blood-bright drop-shadow-[1px_1px_0_#000]" />
              {(p.label || p.title) && (
                <span className="mt-0.5 block max-w-[8rem] truncate bg-black/85 px-1 text-sm text-gold">
                  {p.label || p.title}
                </span>
              )}
            </span>
          ))}
        </div>
      </div>
      {pinSummary ? (
        <p id="world-map-pins" className="sr-only">
          Marcadores en el mapa: {pinSummary}.
        </p>
      ) : null}
    </div>
  );
}

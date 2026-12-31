"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import type { MediaActionResult } from "@/app/cuenta/media-actions";

export type ImageStudioKind = "avatar" | "portrait";

type Props = {
  kind: ImageStudioKind;
  /** Acción servidor: recibe FormData con `image` (blob) y campos ocultos. */
  action?: (fd: FormData) => Promise<MediaActionResult>;
  /**
   * Modo diferido (p. ej. forja): no sube; entrega el blob al padre.
   * Si está definido, tiene prioridad sobre `action`.
   */
  onPrepared?: (blob: Blob, previewUrl: string, pixelated?: boolean) => void;
  hiddenFields?: Record<string, string>;
  label?: string;
  currentUrl?: string | null;
};

const ASPECT: Record<ImageStudioKind, number> = {
  avatar: 1,
  portrait: 3 / 4,
};

const PREVIEW: Record<ImageStudioKind, { w: number; h: number }> = {
  avatar: { w: 160, h: 160 },
  portrait: { w: 150, h: 200 },
};

/** Paleta cálida de la web para cuantizar el pixelado. */
const WARM_PALETTE = [
  [11, 9, 8],
  [42, 26, 18],
  [110, 20, 12],
  [168, 132, 63],
  [200, 168, 92],
  [242, 237, 226],
  [211, 184, 128],
  [58, 50, 41],
  [90, 20, 14],
  [26, 15, 5],
  [162, 72, 40],
  [80, 64, 40],
  [120, 100, 70],
  [40, 80, 50],
  [70, 40, 90],
  [180, 40, 40],
  [28, 22, 16],
  [74, 52, 32],
  [140, 96, 48],
  [196, 148, 72],
  [228, 196, 120],
  [96, 28, 22],
  [48, 36, 64],
  [36, 56, 48],
  [88, 112, 64],
  [156, 72, 56],
  [64, 48, 36],
  [112, 88, 64],
  [48, 40, 32],
  [168, 120, 88],
  [24, 48, 56],
  [200, 88, 48],
];

function clamp(n: number, a: number, b: number) {
  return Math.max(a, Math.min(b, n));
}

function nearestPalette(r: number, g: number, b: number, colors: number) {
  const pal = WARM_PALETTE.slice(0, Math.max(2, Math.min(colors, WARM_PALETTE.length)));
  let best = pal[0];
  let bestD = Infinity;
  for (const p of pal) {
    const d = (r - p[0]) ** 2 + (g - p[1]) ** 2 + (b - p[2]) ** 2;
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

const BAYER4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

/**
 * Estudio de imagen: recorte según destino, pixelado opcional y envío al servidor
 * (que convierte a WebP).
 */
export function ImageStudio({ kind, action, onPrepared, hiddenFields, label, currentUrl }: Props) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [src, setSrc] = useState<HTMLImageElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(currentUrl ?? null);
  const deferred = !!onPrepared;
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragOrigin = useRef({ x: 0, y: 0, ox: 0, oy: 0 });
  const [pixelate, setPixelate] = useState(false);
  const [blockSize, setBlockSize] = useState(8);
  const [colorCount, setColorCount] = useState(16);
  const [dither, setDither] = useState<"none" | "bayer">("none");
  const [contrast, setContrast] = useState(1);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const aspect = ASPECT[kind];
  const preview = PREVIEW[kind];

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const img = src;
    if (!canvas || !img) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const cw = canvas.width;
    const ch = canvas.height;
    ctx.clearRect(0, 0, cw, ch);
    ctx.fillStyle = "#0b0908";
    ctx.fillRect(0, 0, cw, ch);

    const baseScale = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
    const scale = baseScale * zoom;
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    const dx = (cw - dw) / 2 + offset.x;
    const dy = (ch - dh) / 2 + offset.y;
    ctx.imageSmoothingEnabled = !pixelate;
    ctx.drawImage(img, dx, dy, dw, dh);

    if (!pixelate) return;

    // Baja a una rejilla y vuelve a subir con vecino más cercano: bloques enteros, sin medios píxeles.
    const bs = clamp(blockSize, 2, 32);
    const cols = Math.max(1, Math.round(cw / bs));
    const rows = Math.max(1, Math.round(ch / bs));
    const small = document.createElement("canvas");
    small.width = cols;
    small.height = rows;
    const sctx = small.getContext("2d");
    if (!sctx) return;
    sctx.imageSmoothingEnabled = true;
    sctx.drawImage(canvas, 0, 0, cols, rows);
    const raw = sctx.getImageData(0, 0, cols, rows);
    const cFactor = contrast;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const idx = (y * cols + x) * 4;
        let r = clamp(((raw.data[idx] - 128) * cFactor + 128) | 0, 0, 255);
        let g = clamp(((raw.data[idx + 1] - 128) * cFactor + 128) | 0, 0, 255);
        let b = clamp(((raw.data[idx + 2] - 128) * cFactor + 128) | 0, 0, 255);
        if (dither === "bayer") {
          const t = (BAYER4[y % 4][x % 4] / 16 - 0.5) * 24;
          r = clamp(r + t, 0, 255);
          g = clamp(g + t, 0, 255);
          b = clamp(b + t, 0, 255);
        }
        if (colorCount > 0) {
          const p = nearestPalette(r, g, b, colorCount);
          r = p[0];
          g = p[1];
          b = p[2];
        }
        raw.data[idx] = r;
        raw.data[idx + 1] = g;
        raw.data[idx + 2] = b;
        raw.data[idx + 3] = 255;
      }
    }
    sctx.putImageData(raw, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, cw, ch);
    ctx.drawImage(small, 0, 0, cols, rows, 0, 0, cw, ch);
  }, [src, zoom, offset, pixelate, blockSize, colorCount, dither, contrast]);

  useEffect(() => {
    draw();
  }, [draw]);

  const onFile = (file: File | null) => {
    setError(null);
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Elige un archivo de imagen.");
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setSrc(img);
      setZoom(1);
      setOffset({ x: 0, y: 0 });
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      setError("No se pudo leer la imagen.");
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  const roundClass = "";

  const submit = () => {
    const canvas = canvasRef.current;
    if (!canvas || !src) {
      setError("Elige una imagen primero.");
      return;
    }
    setError(null);
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setError("No se pudo exportar el recorte.");
          return;
        }
        if (onPrepared) {
          const url = URL.createObjectURL(blob);
          setPreviewUrl(url);
          setSrc(null);
          onPrepared(blob, url, pixelate);
          return;
        }
        if (!action) {
          setError("Falta la acción de subida.");
          return;
        }
        const fd = new FormData();
        for (const [k, v] of Object.entries(hiddenFields ?? {})) fd.set(k, v);
        fd.set("kind", kind);
        fd.set("image", blob, `${kind}.png`);
        if (pixelate) fd.set("pixelated", "1");
        startTransition(async () => {
          const res = await action(fd);
          if (!res.ok) {
            setError(res.error);
            return;
          }
          setPreviewUrl(res.url);
          setSrc(null);
          router.refresh();
        });
      },
      "image/png",
      0.92,
    );
  };

  const hint = useMemo(
    () => (kind === "avatar" ? "Formato redondo 1:1" : "Retrato rectangular 3:4"),
    [kind],
  );

  return (
    <div className="image-studio flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="label mb-0">{label ?? (kind === "avatar" ? "Imagen de perfil" : "Retrato del héroe")}</p>
        <span className="text-xs text-muted">{hint}</span>
      </div>

      {previewUrl && !src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={previewUrl}
          alt=""
          className={`border-2 border-stone-light object-cover ${roundClass}`}
          style={{ width: preview.w, height: preview.h }}
        />
      )}

      <canvas
        ref={canvasRef}
        width={preview.w * 2}
        height={preview.h * 2}
        className={`border-2 border-stone-light bg-stone-light touch-none ${roundClass} ${src ? "" : "hidden"}`}
        style={{ width: preview.w, height: preview.h, aspectRatio: `${aspect}` }}
        onPointerDown={(e) => {
          if (!src) return;
          (e.target as HTMLElement).setPointerCapture(e.pointerId);
          setDragging(true);
          dragOrigin.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y };
        }}
        onPointerMove={(e) => {
          if (!dragging) return;
          setOffset({
            x: dragOrigin.current.ox + (e.clientX - dragOrigin.current.x),
            y: dragOrigin.current.oy + (e.clientY - dragOrigin.current.y),
          });
        }}
        onPointerUp={() => setDragging(false)}
        onPointerCancel={() => setDragging(false)}
      />

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="sr-only"
        aria-label="Elegir imagen"
        tabIndex={-1}
        onChange={(e) => onFile(e.target.files?.[0] ?? null)}
      />
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => inputRef.current?.click()}>
          Elegir imagen
        </button>
        {src && (
          <button type="button" className="btn btn-sm" disabled={pending} onClick={submit}>
            {pending ? "Subiendo…" : deferred ? "Usar este recorte" : "Guardar imagen"}
          </button>
        )}
      </div>

      {src && (
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="field">
            <span>Zoom</span>
            <input
              className="input"
              type="range"
              min={1}
              max={3}
              step={0.05}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
            />
          </label>
          <label className="field flex-row items-center gap-2">
            <input type="checkbox" checked={pixelate} onChange={(e) => setPixelate(e.target.checked)} />
            <span>Pixelar (estilo de la web)</span>
          </label>
          {pixelate && (
            <>
              <label className="field">
                <span>Tamaño de bloque ({blockSize})</span>
                <input
                  className="input"
                  type="range"
                  min={2}
                  max={24}
                  value={blockSize}
                  onChange={(e) => setBlockSize(Number(e.target.value))}
                />
              </label>
              <label className="field">
                <span>Colores</span>
                <select
                  className="input"
                  value={colorCount}
                  onChange={(e) => setColorCount(Number(e.target.value))}
                >
                  <option value={8}>8</option>
                  <option value={16}>16</option>
                  <option value={32}>32</option>
                  <option value={0}>Sin reducir</option>
                </select>
              </label>
              <label className="field">
                <span>Tramado</span>
                <select
                  className="input"
                  value={dither}
                  onChange={(e) => setDither(e.target.value as "none" | "bayer")}
                >
                  <option value="none">Ninguno</option>
                  <option value="bayer">Bayer</option>
                </select>
              </label>
              <label className="field">
                <span>Contraste ({contrast.toFixed(2)})</span>
                <input
                  className="input"
                  type="range"
                  min={0.6}
                  max={1.8}
                  step={0.05}
                  value={contrast}
                  onChange={(e) => setContrast(Number(e.target.value))}
                />
              </label>
            </>
          )}
        </div>
      )}

      {error && <p className="text-sm text-blood-bright">{error}</p>}
      <p className="text-xs text-muted">Arrastra para encuadrar. Se guarda en WebP optimizado.</p>
    </div>
  );
}

/**
 * Coordenadas de overlay para assets/templates/aventuras-sheet.pdf.
 * Origen imagen: arriba-izquierda (px 1240×1754). PDF: abajo-izquierda (pt A4).
 * Calibrado midiendo la plantilla raster (scripts/calibrate-aventuras-pdf.mjs).
 */

export const AVENTURAS_IMG = { w: 1240, h: 1754 } as const;
export const AVENTURAS_PAGE = { w: 595.2, h: 841.92 } as const;

export type FieldPt = {
  /** Página 0-based */
  page: 0 | 1;
  x: number;
  y: number;
  size: number;
  maxLen?: number;
};

/** Convierte px imagen (origen top-left) → puntos PDF (origen bottom-left). */
export function imgToPdf(ix: number, iy: number): { x: number; y: number } {
  return {
    x: ix * (AVENTURAS_PAGE.w / AVENTURAS_IMG.w),
    y: AVENTURAS_PAGE.h - iy * (AVENTURAS_PAGE.h / AVENTURAS_IMG.h),
  };
}

function f(page: 0 | 1, ix: number, iy: number, size: number, maxLen?: number): FieldPt {
  const { x, y } = imgToPdf(ix, iy);
  return { page, x, y, size, maxLen };
}

/** Cajas de característica (centros medidos). */
const ATTR_CY = [660, 726, 794, 860, 926, 992] as const;
const ATTR_CX = 305;
const MOD_CX = 475;
const MOD_DY = 12;

export const AVENTURAS_FIELDS = {
  // Líneas de cabecera medidas a y≈293 / y≈360; baseline un poco por encima.
  nombre: f(0, 280, 290, 11, 36),
  clase: f(0, 570, 290, 10, 22),
  nivel: f(0, 835, 290, 10, 4),
  px: f(0, 920, 290, 9, 8),
  alineamiento: f(0, 280, 357, 9, 16),
  movimiento: f(0, 470, 357, 9, 8),
  iniciativa: f(0, 640, 357, 9, 6),
  /** Escudo CA (izq. de «Con Escudo»). */
  ca: f(0, 390, 475, 14, 4),
  /** PG actuales / máximos a ambos lados de la barra (~x=610). */
  pgActual: f(0, 555, 490, 12, 4),
  pgMax: f(0, 655, 490, 12, 4),
  dadoGolpe: f(0, 680, 548, 9, 6),
  attrs: ATTR_CY.map((cy) => f(0, ATTR_CX, cy, 12, 3)),
  mods: ATTR_CY.map((cy) => f(0, MOD_CX, cy + MOD_DY, 9, 4)),
  /** Filas de armas. */
  armaName: [1120, 1160, 1200, 1240].map((cy) => f(0, 275, cy, 8, 22)),
  armaAtaque: [1120, 1160, 1200, 1240].map((cy) => f(0, 475, cy, 8, 8)),
  armaDano: [1120, 1160, 1200, 1240].map((cy) => f(0, 575, cy, 8, 10)),
  /** Línea «Idiomas». */
  idiomas: f(0, 280, 1455, 8, 70),
  jugador: f(0, 280, 1555, 8, 40),
  /** Página 2: habilidades / equipo */
  habilidades: { page: 1 as const, x: imgToPdf(250, 340).x, y: imgToPdf(250, 340).y, size: 8, maxWidth: 380, lineH: 11 },
  equipo: { page: 1 as const, x: imgToPdf(250, 990).x, y: imgToPdf(250, 990).y, size: 8, maxWidth: 380, lineH: 11 },
} as const;

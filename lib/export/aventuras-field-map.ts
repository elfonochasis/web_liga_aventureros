/**
 * Coordenadas de overlay para assets/templates/aventuras-sheet.pdf.
 * Origen imagen: arriba-izquierda (px 1240×1754). PDF: abajo-izquierda (pt A4).
 * Calibrado contra la plantilla raster (círculos CA/salvación, cajas PG, rejilla to-hit).
 */

export const AVENTURAS_IMG = { w: 1240, h: 1754 } as const;
export const AVENTURAS_PAGE = { w: 595.2, h: 841.92 } as const;

export type FieldPt = {
  page: 0 | 1;
  x: number;
  y: number;
  size: number;
  maxLen?: number;
  /** Si true, `x` es el centro horizontal del texto. */
  center?: boolean;
  /**
   * Compensación vertical de baseline (pt) respecto al ancla imagen.
   * Valores positivos suben el texto (útil en círculos/cajas).
   */
  baselineNudge?: number;
};

export function imgToPdf(ix: number, iy: number): { x: number; y: number } {
  return {
    x: ix * (AVENTURAS_PAGE.w / AVENTURAS_IMG.w),
    y: AVENTURAS_PAGE.h - iy * (AVENTURAS_PAGE.h / AVENTURAS_IMG.h),
  };
}

function f(
  page: 0 | 1,
  ix: number,
  iy: number,
  size: number,
  maxLen?: number,
  center?: boolean,
  baselineNudge?: number,
): FieldPt {
  const { x, y } = imgToPdf(ix, iy);
  return { page, x, y, size, maxLen, center, baselineNudge };
}

const ATTR_CY = [660, 726, 794, 860, 926, 992] as const;
const ATTR_CX = 305;
const MOD_CX = 475;
const MOD_DY = 12;
const ARMA_CY = [1120, 1160, 1200, 1240] as const;
/** Centros de los 5 círculos de salvación (orden: veneno→conjuros). */
const SAVE_CY = [630, 688, 746, 804, 862] as const;
const SAVE_CX = 728;
/** Cajas «Para golpear CA» de AC 9 → 0 (centros). */
const TOHIT_Y = 1305;
const TOHIT_X0 = 314;
const TOHIT_STEP = 52;

export const AVENTURAS_FIELDS = {
  nombre: f(0, 280, 290, 13, 36),
  clase: f(0, 570, 290, 12, 22),
  nivel: f(0, 835, 290, 12, 4),
  px: f(0, 920, 290, 11, 8),
  alineamiento: f(0, 280, 357, 11, 16),
  movimiento: f(0, 470, 357, 11, 8),
  iniciativa: f(0, 640, 357, 11, 6),
  /** Centro del escudo CA. */
  ca: f(0, 318, 470, 16, 4, true, 5),
  pgActual: f(0, 540, 490, 14, 4, true, 4),
  pgMax: f(0, 640, 490, 14, 4, true, 4),
  /** Tras la etiqueta «Dado de Golpe:». */
  dadoGolpe: f(0, 580, 545, 12, 6),
  attrs: ATTR_CY.map((cy) => f(0, ATTR_CX, cy, 14, 3, true, 4)),
  mods: ATTR_CY.map((cy) => f(0, MOD_CX, cy + MOD_DY, 11, 4)),
  saves: SAVE_CY.map((cy) => f(0, SAVE_CX, cy, 12, 3, true, 4)),
  armaName: ARMA_CY.map((cy) => f(0, 275, cy, 10, 22)),
  /** Columna Ataque (antes demasiado a la izquierda). */
  armaAtaque: ARMA_CY.map((cy) => f(0, 528, cy, 10, 8, true)),
  armaDano: ARMA_CY.map((cy) => f(0, 605, cy, 10, 12)),
  armaAlcance: ARMA_CY.map((cy) => f(0, 720, cy, 9, 14)),
  /** Valores a tirar vs CA 9…0 (dentro de las cajas, no sobre las etiquetas). */
  toHit: Array.from({ length: 10 }, (_, i) =>
    f(0, TOHIT_X0 + i * TOHIT_STEP, TOHIT_Y, 11, 2, true, 3),
  ),
  idiomas: f(0, 380, 1425, 10, 55),
  /** Misma línea que idiomas (la plantilla no tiene campo Jugador). */
  jugador: f(0, 780, 1425, 10, 28),
  /** Página 2: bloques separados para no solapar. */
  habilidades: {
    page: 1 as const,
    x: imgToPdf(250, 320).x,
    y: imgToPdf(250, 320).y,
    size: 10,
    maxWidth: 380,
    lineH: 12,
    maxLines: 22,
  },
  conjuros: {
    page: 1 as const,
    x: imgToPdf(250, 620).x,
    y: imgToPdf(250, 620).y,
    size: 10,
    maxWidth: 380,
    lineH: 12,
    maxLines: 10,
  },
  equipo: {
    page: 1 as const,
    x: imgToPdf(250, 990).x,
    y: imgToPdf(250, 990).y,
    size: 10,
    maxWidth: 380,
    lineH: 13,
    maxLines: 20,
  },
  notas: {
    page: 1 as const,
    x: imgToPdf(250, 1280).x,
    y: imgToPdf(250, 1280).y,
    size: 9,
    maxWidth: 380,
    lineH: 11,
    maxLines: 12,
  },
} as const;

/** Anclas imagen (top-left) para scripts/calibrate-aventuras-pdf.mjs — misma fuente que AVENTURAS_FIELDS. */
export const AVENTURAS_CALIB_MARKS_P1: [string, number, number][] = [
  ["nombre", 280, 290],
  ["clase", 570, 290],
  ["nivel", 835, 290],
  ["px", 920, 290],
  ["ali", 280, 357],
  ["mov", 470, 357],
  ["ini", 640, 357],
  ["ca", 318, 470],
  ["pgA", 540, 490],
  ["pgM", 640, 490],
  ["dado", 580, 545],
  ["fue", 305, 660],
  ["des", 305, 726],
  ["con", 305, 794],
  ["int", 305, 860],
  ["sab", 305, 926],
  ["car", 305, 992],
  ["sv0", SAVE_CX, SAVE_CY[0]],
  ["sv1", SAVE_CX, SAVE_CY[1]],
  ["sv2", SAVE_CX, SAVE_CY[2]],
  ["sv3", SAVE_CX, SAVE_CY[3]],
  ["sv4", SAVE_CX, SAVE_CY[4]],
  ["ar1", 275, 1120],
  ["atk1", 528, 1120],
  ["t0", TOHIT_X0, TOHIT_Y],
  ["t9", TOHIT_X0 + 9 * TOHIT_STEP, TOHIT_Y],
  ["idi", 380, 1425],
  ["jug", 780, 1425],
];

export const AVENTURAS_CALIB_MARKS_P2: [string, number, number][] = [
  ["hab", 250, 320],
  ["conj", 250, 620],
  ["eq", 250, 990],
  ["notas", 250, 1280],
];

/**
 * Coordenadas de overlay para assets/templates/aventuras-sheet.pdf.
 * Origen imagen: arriba-izquierda (px 1240×1754). PDF: abajo-izquierda (pt A4).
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
): FieldPt {
  const { x, y } = imgToPdf(ix, iy);
  return { page, x, y, size, maxLen, center };
}

const ATTR_CY = [660, 726, 794, 860, 926, 992] as const;
const ATTR_CX = 305;
const MOD_CX = 475;
const MOD_DY = 12;
const ARMA_CY = [1120, 1160, 1200, 1240] as const;
/** Centros de los 5 círculos de salvación (orden: veneno→conjuros). */
const SAVE_CY = [555, 615, 675, 735, 800] as const;
const SAVE_CX = 918;
/** Cajas «Para golpear CA» de AC 9 → 0. */
const TOHIT_Y = 1288;
const TOHIT_X0 = 268;
const TOHIT_STEP = 54;

export const AVENTURAS_FIELDS = {
  nombre: f(0, 280, 290, 13, 36),
  clase: f(0, 570, 290, 12, 22),
  nivel: f(0, 835, 290, 12, 4),
  px: f(0, 920, 290, 11, 8),
  alineamiento: f(0, 280, 357, 11, 16),
  movimiento: f(0, 470, 357, 11, 8),
  iniciativa: f(0, 640, 357, 11, 6),
  /** Centro del escudo CA. */
  ca: f(0, 378, 472, 16, 4, true),
  pgActual: f(0, 555, 490, 14, 4),
  pgMax: f(0, 655, 490, 14, 4),
  /** Bajo la etiqueta «Dado de Golpe:». */
  dadoGolpe: f(0, 700, 568, 12, 6),
  attrs: ATTR_CY.map((cy) => f(0, ATTR_CX, cy, 14, 3, true)),
  mods: ATTR_CY.map((cy) => f(0, MOD_CX, cy + MOD_DY, 11, 4)),
  saves: SAVE_CY.map((cy) => f(0, SAVE_CX, cy, 12, 3, true)),
  armaName: ARMA_CY.map((cy) => f(0, 275, cy, 10, 22)),
  armaAtaque: ARMA_CY.map((cy) => f(0, 475, cy, 10, 6)),
  armaDano: ARMA_CY.map((cy) => f(0, 575, cy, 10, 12)),
  armaAlcance: ARMA_CY.map((cy) => f(0, 700, cy, 9, 14)),
  /** Valores a tirar vs CA 9…0. */
  toHit: Array.from({ length: 10 }, (_, i) => f(0, TOHIT_X0 + i * TOHIT_STEP, TOHIT_Y, 11, 2, true)),
  idiomas: f(0, 280, 1455, 10, 70),
  jugador: f(0, 280, 1555, 10, 40),
  habilidades: { page: 1 as const, x: imgToPdf(250, 340).x, y: imgToPdf(250, 340).y, size: 10, maxWidth: 380, lineH: 13 },
  equipo: { page: 1 as const, x: imgToPdf(250, 990).x, y: imgToPdf(250, 990).y, size: 10, maxWidth: 380, lineH: 13 },
} as const;

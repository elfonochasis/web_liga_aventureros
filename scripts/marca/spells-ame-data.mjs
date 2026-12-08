/**
 * Datos de apoyo para el extractor de conjuros de «Aventuras en la Marca del Este».
 * Todo lo que el OCR de caja_roja.pdf.md no permite recuperar automáticamente vive aquí,
 * con referencia a la línea del markdown (1-based) para poder revisarlo.
 */

/** Secciones: [lista, nivel, línea inicial (1-based), línea final exclusiva]. */
export const SECTIONS = [
  ["mago", 1, 2557, 2820],
  ["mago", 2, 2820, 3026],
  ["mago", 3, 3026, 3192],
  ["mago", 4, 3192, 3394],
  ["mago", 5, 3394, 3568],
  ["mago", 6, 3568, 3712],
  ["mago", 7, 3712, 3861], // el rótulo "nivel 7" se perdió en el OCR
  ["mago", 8, 3861, 4041],
  ["mago", 9, 4041, 4202],
  ["clerigo", 1, 4202, 4337],
  ["clerigo", 2, 4337, 4521],
  ["clerigo", 3, 4521, 4691],
  ["clerigo", 4, 4691, 4811],
  ["clerigo", 5, 4811, 4931],
  ["clerigo", 6, 4931, 5065],
  ["clerigo", 7, 5065, 5222],
  ["druida", 1, 5224, 5344],
  ["druida", 2, 5344, 5474],
  ["druida", 3, 5474, 5580],
  ["druida", 4, 5580, 5704],
  ["druida", 5, 5704, 5802],
  ["druida", 6, 5802, 5904],
  ["druida", 7, 5904, 5975],
];

/** Nombres que el OCR rompe: clave = nombre normalizado (sin acentos/espacios/puntuación). */
const FIXES = {
  "Convocar monstruo si": "Convocar monstruos I",
  "Convocar anima le si": "Convocar animales I",
  "Cegue ra": "Ceguera",
  "Len ti tud": "Lentitud",
  "Imbecili dad": "Imbecilidad",
  "Re c haz o": "Rechazo",
  "Men te en blanco": "Mente en blanco",
  "P resciencia": "Presciencia",
  "Augu rio": "Augurio",
  "Si esta": "Siesta",
  "Plega ria": "Plegaria",
  "Montu ra": "Montura",
  "Bayas druídica s": "Bayas druídicas",
  "Veneno len to": "Veneno lento",
  "Agua a e rea": "Agua aérea",
  "Llamará tormenta de relámpagos": "Llamar a tormenta de relámpagos",
  "De la piedra ala carne": "De la piedra a la carne",
  "Hechizar alas masas": "Hechizar a las masas",
  "Localizar animal eso plantas": "Localizar animal o plantas",
  "Escudo de fuego hielo dekarkemish": "Escudo de fuego/hielo de Karkemish",
  "Antipatía simpatía": "Antipatía/simpatía",
  "Tronco siempreardiente": "Tronco siempre ardiente",
};
const n = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
export const NAME_FIXES = Object.fromEntries(Object.entries(FIXES).map(([k, v]) => [n(k), v]));

/** Anclas falsas a descartar: "lista:nivel:línea". */
export const DROP_ANCHORS = new Set([]);


/** Rótulos falsos que el OCR detecta como conjuro (títulos de capítulo, nombres fundidos). Clave normalizada. */
export const DROP_NAMES = new Set(
  ["Cono de frío Crear objeto", "Nube incendiaria Terremoto", "Capítulo 6 aventuras y desventuras"].map(n),
);

/**
 * Alcance/duración cuando la línea de estadísticas quedó irrecuperable (tabla fundida).
 * Clave normalizada → [alcance, duración]. Valores deducidos de la celda «A/D» más cercana.
 */
export const STAT_OVERRIDES = Object.fromEntries(
  Object.entries({
    "Meteoros ígneos de Nébula": ["70 metros + 10 metros/nivel", "Especial"],
    Atrapar: ["10 metros", "Especial"],
  }).map(([k, v]) => [n(k), v]),
);
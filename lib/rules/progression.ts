/**
 * Progresión por nivel: tablas XP y rasgos desbloqueados (seed / UI).
 * Nivel 1: los mapas dejan vacío; attachProgression usa cls.features.
 */
import { defaultXpTableFor } from "./xp";
import type { ClassDef, ClassProgressionRow } from "./types";

/** Completa xpTable y progression en una ClassDef. */
export function attachProgression(
  cls: ClassDef,
  gainedByLevel?: Record<number, string[]>,
): ClassDef {
  const xpTable = cls.xpTable?.length ? cls.xpTable : defaultXpTableFor(cls);
  const maxLevel = cls.maxLevel ?? Math.min(20, xpTable.length);

  const progression: ClassProgressionRow[] = [];
  for (let level = 1; level <= maxLevel; level++) {
    const features =
      level === 1
        ? gainedByLevel?.[1] ?? cls.features ?? []
        : gainedByLevel?.[level] ?? [];
    const xp = xpTable[level - 1] ?? xpTable[xpTable.length - 1] ?? 0;
    const row: ClassProgressionRow = { level, xp };
    if (features.length > 0) row.features = features;
    progression.push(row);
  }

  return { ...cls, xpTable, progression };
}

/** Hitos de nivel — Aventuras en la Marca del Este (Caja Roja + avanzadas). */
export const AVENTURAS_PROGRESSION: Record<string, Record<number, string[]>> = {
  clerigo: {
    3: ["Mejora la tabla de expulsar muertos vivientes."],
    5: ["Acceso a conjuros de nivel 3 (lista clérigo)."],
    7: ["Acceso a conjuros de nivel 4."],
    9: ["Acceso a conjuros de nivel 5."],
    12: ["Tira expulsar muertos vivientes con bonificación notable."],
  },
  elfo: {
    4: ["Acceso a conjuros de nivel 2 (lista mago)."],
    6: ["Acceso a conjuros de nivel 3."],
    8: ["Acceso a conjuros de nivel 4."],
    10: ["Tope de nivel 10; conjuros de nivel 5 según manual."],
  },
  enano: {
    4: ["Resistencias defensivas frente a conjuros y venenos (según manual)."],
    8: ["Veterano subterráneo: detección y combate pericia."],
    12: ["Tope de nivel 12 (raza-como-clase)."],
  },
  explorador: {
    4: ["Bonificador mejorado contra humanoides elegidos."],
    8: ["Rastreo y combate en terreno agreste avanzados."],
    12: ["Maestría de exploración y emboscadas."],
  },
  guerrero: {
    3: ["Ataque con refinamiento marcial (+1 implícito en tabla de combate)."],
    7: ["Veterano de guerra; resistencia en primera línea."],
    12: ["Comandante de campo (reconocimiento lord)."],
    14: ["Ataques múltiples o ráfaga según reglas de combate del manual."],
  },
  halfling: {
    4: ["Sigilo y proyectiles con bonificación superior al aire libre."],
    8: ["Tope de nivel 8 (raza-como-clase)."],
  },
  ladron: {
    2: ["Habilidades de ladrón suben un escalón en la tabla de clase."],
    4: ["Mayor éxito al abrir cerraduras y desactivar trampas."],
    6: ["Sigilo y trepar con porcentajes altos."],
    8: ["Ataque por la espalda con daño mejorado."],
    10: ["Maestro del sigilo y lectura de intenciones."],
    12: ["Leyenda callejera; habilidades al máximo típico."],
  },
  mago: {
    3: ["Acceso a conjuros de nivel 2."],
    5: ["Acceso a conjuros de nivel 3."],
    7: ["Acceso a conjuros de nivel 4."],
    9: ["Acceso a conjuros de nivel 5."],
    11: ["Acceso a conjuros de nivel 6."],
  },
  paladin: {
    3: ["Imposición de manos y detectar el mal más fiables."],
    6: ["Aura de protección contra el mal (según manual)."],
    9: ["Acceso a conjuros de clérigo desde este nivel (sin pergaminos)."],
    12: ["Paladín consumado; conjuros de mayor nivel según lista."],
  },
  asesino: {
    3: ["Venenos y disfraces con mayor eficacia."],
    6: ["Habilidades de ladrón elevadas; asesinato en emboscada."],
    9: ["Red de contactos oscuros (según manual)."],
    12: ["Maestro asesino; habilidades cercanas al tope."],
    15: ["Tope de nivel 15."],
  },
  barbaro: {
    3: ["Furia o resistencia al daño incrementada."],
    6: ["Instintos del yermo afilados en combate."],
    9: ["Campeón tribal; endurecimiento físico."],
    12: ["Frenesí veterano (según manual)."],
    15: ["Tope de nivel 15."],
  },
  bardo: {
    4: ["Inspiración y lore con alcance ampliado."],
    8: ["Magia menor o habilidades mixtas intermedias."],
    12: ["Influencia social y combate versátil."],
    16: ["Maestro bardico de campo y corte."],
    20: ["Tope de nivel 20; leyenda itinerante."],
  },
  "elfo-oscuro": {
    4: ["Conjuros de nivel 2 (lista mago)."],
    6: ["Conjuros de nivel 3."],
    8: ["Sentidos del Inframundo en combate."],
    10: ["Tope de nivel 10."],
  },
  gnomo: {
    4: ["Ilusiones menores y tratos con bestias de madriguera."],
    7: ["Ingenio defensivo y trampas rúnicas."],
    10: ["Tope de nivel 10 (raza-como-clase)."],
  },
  semielfo: {
    5: ["Versatilidad híbrida: combate y pericias sociales."],
    10: ["Veterano con detectar secretos fiable."],
    15: ["Tope de nivel 15."],
  },
  semiorco: {
    4: ["Resistencia física en combate sostenido."],
    8: ["Fuerza bruta de veterano."],
    12: ["Tope de nivel 12 (raza-como-clase)."],
  },
  druida: {
    3: ["Acceso a conjuros de nivel 2 (lista druida)."],
    5: ["Acceso a conjuros de nivel 3."],
    7: ["Identificar plantas y pureza de tierra."],
    10: ["Acceso a conjuros de nivel 4 y vínculo con animales."],
    12: ["Forma animal u otros poderes druidicos altos (manual)."],
    14: ["Tope de nivel 14."],
  },
};

/** Hitos de nivel — Crónicas de la Marca del Este. */
export const CRONICAS_PROGRESSION: Record<string, Record<number, string[]>> = {
  asesino: {
    3: ["Tabla de habilidades de asesino: escalón intermedio."],
    6: ["Venenos, trampas y sigilo avanzados."],
    9: ["Especialista en eliminación silenciosa."],
    12: ["Maestro asesino; habilidades altas en todas las columnas."],
  },
  barbaro: {
    3: ["Furia con daño o resistencia aumentada."],
    6: ["Supervivencia y combate sin armadura endurecido."],
    9: ["Campeón del yermo."],
    12: ["Coloso salvaje; DG d12 al máximo ritmo."],
  },
  bardo: {
    4: ["Inspiración y conocimientos de lore ampliados."],
    8: ["Habilidades de bardo de nivel medio."],
    12: ["Maestro de música e influencia."],
    16: ["Leyenda de salones y batalla."],
  },
  caballero: {
    4: ["Liderazgo de montura y escuderos (según manual)."],
    8: ["Código de caballería y honores de corte."],
    12: ["Señor de la guerra honorable."],
  },
  clerigo: {
    3: ["Mejora expulsar / influir muertos vivientes."],
    5: ["Acceso a conjuros de nivel 3 (lista clérigo)."],
    7: ["Acceso a conjuros de nivel 4."],
    9: ["Acceso a conjuros de nivel 5."],
    12: ["Sumo clérigo; tabla de muertos vivientes alta."],
  },
  druida: {
    3: ["Conjuros de nivel 2 (lista druida)."],
    5: ["Conjuros de nivel 3."],
    7: ["Poderes de la naturaleza intermedios."],
    9: ["Conjuros de nivel 4; formas menores si aplica."],
    12: ["Archidruida en formación."],
  },
  explorador: {
    4: ["Rastreo y camuflaje superiores."],
    8: ["Cazador de contrarios naturales elegidos."],
    12: ["Maestro del terreno abierto y la emboscada."],
  },
  guerrero: {
    3: ["Maestría marcial en la tabla de ataque."],
    7: ["Veterano con cualquier arma y armadura."],
    12: ["Campeón; múltiples ataques o equivalente según manual."],
    16: ["Leyenda marcial de la Marca."],
  },
  ilusionista: {
    3: ["Acceso a conjuros de nivel 2 (lista ilusionista)."],
    5: ["Acceso a conjuros de nivel 3."],
    7: ["Acceso a conjuros de nivel 4."],
    9: ["Acceso a conjuros de nivel 5."],
    12: ["Grandes ilusiones y engaños de guerra."],
  },
  ladron: {
    2: ["Habilidades de ladrón: primer salto en la tabla."],
    4: ["Abrir cerraduras y trampas con mejores porcentajes."],
    6: ["Sigilo y escuchar avanzados."],
    9: ["Ladrón experto; ataque sorpresa letal."],
    12: ["Maestro ladrón."],
  },
  mago: {
    3: ["Acceso a conjuros de nivel 2."],
    5: ["Acceso a conjuros de nivel 3."],
    7: ["Acceso a conjuros de nivel 4."],
    9: ["Acceso a conjuros de nivel 5."],
    12: ["Acceso a conjuros de nivel 6."],
  },
  mistico: {
    3: ["Poderes de ki o armas naturales intermedios."],
    6: ["Movimiento y golpes sin armadura reforzados."],
    9: ["Disciplina mística superior."],
    12: ["Maestro de las artes internas (DG d12)."],
  },
  paladin: {
    4: ["Imposición de manos y aura sagrada."],
    8: ["Código sagrado; resistencia a influencias malignas."],
    12: ["Paladín de la Marca; poderes de juicio divino."],
  },
};
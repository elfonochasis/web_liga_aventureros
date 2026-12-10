/**
 * Progresión por nivel: tablas XP y rasgos desbloqueados (seed / UI).
 * Nivel 1: los mapas dejan vacío; attachProgression usa cls.features.
 * Formato de rasgos: «Título corto | Descripción larga» vía `feat()`.
 */
import { feat } from "./feature-text";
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
    3: [
      feat(
        "Expulsar (mejorado)",
        "La tabla de expulsar / controlar muertos vivientes mejora respecto a niveles inferiores.",
      ),
    ],
    5: [feat("Conjuros nivel 3", "Acceso a conjuros de nivel 3 de la lista de clérigo.")],
    7: [feat("Conjuros nivel 4", "Acceso a conjuros de nivel 4 de la lista de clérigo.")],
    9: [feat("Conjuros nivel 5", "Acceso a conjuros de nivel 5 de la lista de clérigo.")],
    12: [
      feat(
        "Expulsar (alto)",
        "Tira de expulsar muertos vivientes con bonificación notable según la tabla de nivel alto.",
      ),
    ],
  },
  elfo: {
    4: [feat("Conjuros nivel 2", "Acceso a conjuros de nivel 2 de la lista de mago.")],
    6: [feat("Conjuros nivel 3", "Acceso a conjuros de nivel 3 de la lista de mago.")],
    8: [feat("Conjuros nivel 4", "Acceso a conjuros de nivel 4 de la lista de mago.")],
    10: [
      feat(
        "Tope racial",
        "Nivel máximo 10 (raza-como-clase); conjuros de nivel 5 según el manual.",
      ),
    ],
  },
  enano: {
    4: [
      feat(
        "Resistencias",
        "Resistencias defensivas frente a conjuros y venenos según el manual del enano.",
      ),
    ],
    8: [
      feat(
        "Veterano subterráneo",
        "Detección de trampas / desniveles y combate en entornos de piedra con mayor pericia.",
      ),
    ],
    12: [feat("Tope racial", "Nivel máximo 12 (raza-como-clase).")],
  },
  explorador: {
    4: [
      feat(
        "Cazador de humanoides",
        "Bonificador mejorado contra humanoides / enemigos naturales elegidos.",
      ),
    ],
    8: [
      feat(
        "Yermo avanzado",
        "Rastreo y combate en terreno agreste con técnicas avanzadas de exploración.",
      ),
    ],
    12: [feat("Maestría exploradora", "Maestría de exploración, supervivencia y emboscadas.")],
  },
  guerrero: {
    3: [
      feat(
        "Refinamiento marcial",
        "Progresión de combate mejorada (+1 implícito en la tabla de ataque del guerrero).",
      ),
    ],
    7: [feat("Veterano de guerra", "Resistencia y ofensiva propias de un veterano de primera línea.")],
    12: [feat("Comandante de campo", "Reconocimiento de lord / mando en el campo de batalla.")],
    14: [
      feat(
        "Ataques múltiples",
        "Ataques múltiples o ráfaga según las reglas de combate del manual.",
      ),
    ],
  },
  halfling: {
    4: [
      feat(
        "Proyectiles y sigilo",
        "Sigilo y proyectiles con bonificación superior al aire libre.",
      ),
    ],
    8: [feat("Tope racial", "Nivel máximo 8 (raza-como-clase).")],
  },
  ladron: {
    2: [
      feat(
        "Habilidades (escalón)",
        "Las habilidades de ladrón suben un escalón en la tabla de clase.",
      ),
    ],
    4: [
      feat(
        "Cerraduras y trampas",
        "Mayor éxito al abrir cerraduras y desactivar trampas.",
      ),
    ],
    6: [feat("Sigilo y trepar", "Sigilo y trepar con porcentajes altos en la tabla de ladrón.")],
    8: [feat("Ataque por la espalda", "Ataque por la espalda / backstab con daño mejorado.")],
    10: [feat("Maestro del sigilo", "Maestro del sigilo y lectura de intenciones en la ciudad.")],
    12: [feat("Leyenda callejera", "Habilidades de ladrón al máximo típico de la tabla.")],
  },
  mago: {
    3: [feat("Conjuros nivel 2", "Acceso a conjuros arcanos de nivel 2.")],
    5: [feat("Conjuros nivel 3", "Acceso a conjuros arcanos de nivel 3.")],
    7: [feat("Conjuros nivel 4", "Acceso a conjuros arcanos de nivel 4.")],
    9: [feat("Conjuros nivel 5", "Acceso a conjuros arcanos de nivel 5.")],
    11: [feat("Conjuros nivel 6", "Acceso a conjuros arcanos de nivel 6.")],
  },
  paladin: {
    3: [
      feat(
        "Imposición fiable",
        "Imposición de manos y detectar el mal más fiables que en niveles bajos.",
      ),
    ],
    6: [
      feat(
        "Aura contra el mal",
        "Aura de protección contra el mal según el manual del paladín.",
      ),
    ],
    9: [
      feat(
        "Conjuros de clérigo",
        "Acceso a conjuros de clérigo desde este nivel (sin pergaminos).",
      ),
    ],
    12: [
      feat(
        "Paladín consumado",
        "Paladín consumado; conjuros de mayor nivel según la lista de clérigo.",
      ),
    ],
  },
  asesino: {
    3: [feat("Venenos y disfraces", "Venenos y disfraces con mayor eficacia que en niveles bajos.")],
    6: [
      feat(
        "Emboscada letal",
        "Habilidades de ladrón elevadas; asesinato en emboscada según el manual.",
      ),
    ],
    9: [feat("Contactos oscuros", "Red de contactos oscuros según el manual del asesino.")],
    12: [feat("Maestro asesino", "Maestro asesino; habilidades cercanas al tope de la tabla.")],
    15: [feat("Tope de clase", "Nivel máximo 15.")],
  },
  barbaro: {
    3: [feat("Furia reforzada", "Furia o resistencia al daño incrementada según el manual.")],
    6: [feat("Instintos del yermo", "Instintos del yermo afilados en combate salvaje.")],
    9: [feat("Campeón tribal", "Campeón tribal; endurecimiento físico de alto nivel.")],
    12: [feat("Frenesí veterano", "Frenesí veterano según las reglas del bárbaro.")],
    15: [feat("Tope de clase", "Nivel máximo 15.")],
  },
  bardo: {
    4: [feat("Inspiración ampliada", "Inspiración y lore con alcance ampliado.")],
    8: [feat("Artes mixtas", "Magia menor o habilidades mixtas de nivel intermedio.")],
    12: [feat("Influencia versátil", "Influencia social y combate versátil de bardo veterano.")],
    16: [feat("Maestro bárdico", "Maestro bárdico de campo y corte.")],
    20: [feat("Tope de clase", "Nivel máximo 20; leyenda itinerante.")],
  },
  "elfo-oscuro": {
    4: [feat("Conjuros nivel 2", "Conjuros de nivel 2 de la lista de mago.")],
    6: [feat("Conjuros nivel 3", "Conjuros de nivel 3 de la lista de mago.")],
    8: [feat("Sentidos del Inframundo", "Sentidos del Inframundo aplicados al combate.")],
    10: [feat("Tope racial", "Nivel máximo 10 (raza-como-clase).")],
  },
  gnomo: {
    4: [
      feat(
        "Ilusiones y bestias",
        "Ilusiones menores y tratos con bestias de madriguera según el manual.",
      ),
    ],
    7: [feat("Ingenio defensivo", "Ingenio defensivo y trampas rúnicas de gnomo veterano.")],
    10: [feat("Tope racial", "Nivel máximo 10 (raza-como-clase).")],
  },
  semielfo: {
    5: [
      feat(
        "Versatilidad híbrida",
        "Versatilidad híbrida: combate y pericias sociales en equilibrio.",
      ),
    ],
    10: [feat("Detectar secretos", "Veterano con detectar puertas / secretos fiable.")],
    15: [feat("Tope racial", "Nivel máximo 15.")],
  },
  semiorco: {
    4: [feat("Resistencia física", "Resistencia física en combate sostenido.")],
    8: [feat("Fuerza bruta", "Fuerza bruta de veterano en primera línea.")],
    12: [feat("Tope racial", "Nivel máximo 12 (raza-como-clase).")],
  },
  druida: {
    3: [feat("Conjuros nivel 2", "Acceso a conjuros de nivel 2 de la lista druida.")],
    5: [feat("Conjuros nivel 3", "Acceso a conjuros de nivel 3 de la lista druida.")],
    7: [
      feat(
        "Plantas y tierra",
        "Identificar plantas y pureza de tierra según poderes druidicos.",
      ),
    ],
    10: [
      feat(
        "Conjuros y animales",
        "Acceso a conjuros de nivel 4 y vínculo con animales.",
      ),
    ],
    12: [
      feat(
        "Forma animal",
        "Forma animal u otros poderes druidicos altos según el manual.",
      ),
    ],
    14: [feat("Tope de clase", "Nivel máximo 14.")],
  },
};

/** Hitos de nivel — Crónicas de la Marca del Este. */
export const CRONICAS_PROGRESSION: Record<string, Record<number, string[]>> = {
  asesino: {
    3: [feat("Habilidades intermedias", "Tabla de habilidades de asesino: escalón intermedio.")],
    6: [feat("Venenos y sigilo", "Venenos, trampas y sigilo avanzados.")],
    9: [feat("Eliminación silenciosa", "Especialista en eliminación silenciosa.")],
    12: [
      feat(
        "Maestro asesino",
        "Maestro asesino; habilidades altas en todas las columnas de la tabla.",
      ),
    ],
  },
  barbaro: {
    3: [feat("Furia aumentada", "Furia con daño o resistencia aumentada.")],
    6: [
      feat(
        "Sin armadura",
        "Supervivencia y combate sin armadura endurecido por la experiencia.",
      ),
    ],
    9: [feat("Campeón del yermo", "Campeón del yermo; presencia intimidante en la naturaleza.")],
    12: [feat("Coloso salvaje", "Coloso salvaje; DG d12 al máximo ritmo de progresión.")],
  },
  bardo: {
    4: [feat("Lore ampliado", "Inspiración y conocimientos de lore ampliados.")],
    8: [feat("Habilidades medias", "Habilidades de bardo de nivel medio.")],
    12: [feat("Música e influencia", "Maestro de música e influencia social.")],
    16: [feat("Leyenda itinerante", "Leyenda de salones y batalla.")],
  },
  caballero: {
    4: [
      feat(
        "Montura y escuderos",
        "Liderazgo de montura y escuderos según el manual del caballero.",
      ),
    ],
    8: [feat("Código de caballería", "Código de caballería y honores de corte.")],
    12: [feat("Señor de la guerra", "Señor de la guerra honorable; mando en campaña.")],
  },
  clerigo: {
    3: [
      feat(
        "Expulsar (mejorado)",
        "Mejora al expulsar / influir muertos vivientes respecto a niveles bajos.",
      ),
    ],
    5: [feat("Conjuros nivel 3", "Acceso a conjuros de nivel 3 de la lista de clérigo.")],
    7: [feat("Conjuros nivel 4", "Acceso a conjuros de nivel 4 de la lista de clérigo.")],
    9: [feat("Conjuros nivel 5", "Acceso a conjuros de nivel 5 de la lista de clérigo.")],
    12: [
      feat(
        "Sumo clérigo",
        "Sumo clérigo; tabla de muertos vivientes de nivel alto.",
      ),
    ],
  },
  druida: {
    3: [feat("Conjuros nivel 2", "Conjuros de nivel 2 de la lista druida.")],
    5: [feat("Conjuros nivel 3", "Conjuros de nivel 3 de la lista druida.")],
    7: [feat("Poderes de la naturaleza", "Poderes de la naturaleza intermedios.")],
    9: [
      feat(
        "Conjuros y formas",
        "Conjuros de nivel 4; formas menores si aplica según el manual.",
      ),
    ],
    12: [feat("Archidruida", "Archidruida en formación; poderes naturales altos.")],
  },
  explorador: {
    4: [feat("Rastreo superior", "Rastreo y camuflaje superiores en campo abierto.")],
    8: [
      feat(
        "Cazador elegido",
        "Cazador de contrarios naturales elegidos con bonificadores reforzados.",
      ),
    ],
    12: [
      feat(
        "Maestro del terreno",
        "Maestro del terreno abierto y la emboscada.",
      ),
    ],
  },
  guerrero: {
    3: [feat("Maestría marcial", "Maestría marcial reflejada en la tabla de ataque.")],
    7: [feat("Veterano armado", "Veterano con cualquier arma y armadura.")],
    12: [
      feat(
        "Campeón",
        "Campeón; múltiples ataques o equivalente según el manual.",
      ),
    ],
    16: [feat("Leyenda marcial", "Leyenda marcial de la Marca del Este.")],
  },
  ilusionista: {
    3: [feat("Conjuros nivel 2", "Acceso a conjuros de nivel 2 de la lista de ilusionista.")],
    5: [feat("Conjuros nivel 3", "Acceso a conjuros de nivel 3 de la lista de ilusionista.")],
    7: [feat("Conjuros nivel 4", "Acceso a conjuros de nivel 4 de la lista de ilusionista.")],
    9: [feat("Conjuros nivel 5", "Acceso a conjuros de nivel 5 de la lista de ilusionista.")],
    12: [feat("Grandes ilusiones", "Grandes ilusiones y engaños de guerra.")],
  },
  ladron: {
    2: [feat("Habilidades (escalón)", "Habilidades de ladrón: primer salto en la tabla.")],
    4: [
      feat(
        "Cerraduras y trampas",
        "Abrir cerraduras y trampas con mejores porcentajes.",
      ),
    ],
    6: [feat("Sigilo y escuchar", "Sigilo y escuchar avanzados.")],
    9: [feat("Ataque sorpresa", "Ladrón experto; ataque sorpresa letal.")],
    12: [feat("Maestro ladrón", "Maestro ladrón; tope típico de la tabla de habilidades.")],
  },
  mago: {
    3: [feat("Conjuros nivel 2", "Acceso a conjuros arcanos de nivel 2.")],
    5: [feat("Conjuros nivel 3", "Acceso a conjuros arcanos de nivel 3.")],
    7: [feat("Conjuros nivel 4", "Acceso a conjuros arcanos de nivel 4.")],
    9: [feat("Conjuros nivel 5", "Acceso a conjuros arcanos de nivel 5.")],
    12: [feat("Conjuros nivel 6", "Acceso a conjuros arcanos de nivel 6.")],
  },
  mistico: {
    3: [feat("Ki intermedio", "Poderes de ki o armas naturales intermedios.")],
    6: [
      feat(
        "Sin armadura reforzado",
        "Movimiento y golpes sin armadura reforzados por la disciplina.",
      ),
    ],
    9: [feat("Disciplina superior", "Disciplina mística superior.")],
    12: [feat("Artes internas", "Maestro de las artes internas (DG d12).")],
  },
  paladin: {
    4: [feat("Imposición y aura", "Imposición de manos y aura sagrada.")],
    8: [
      feat(
        "Código sagrado",
        "Código sagrado; resistencia a influencias malignas.",
      ),
    ],
    12: [
      feat(
        "Juicio divino",
        "Paladín de la Marca; poderes de juicio divino.",
      ),
    ],
  },
};

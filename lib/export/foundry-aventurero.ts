/**
 * Export JSON compatible con el importador Foundry (formatoVersion 3).
 * @see https://github.com/elfonochasis/foundryvtt_marcadeleste
 */
import { resolveHeroAbilities } from "@/lib/heroes/abilities";
import { attrModFor, findSpell, getBundle, resolveGameSystem, type ClassDef, type GameSystemId } from "@/lib/rules";
import type { Hero, HeroInventoryItem, HeroSpellRow } from "@/lib/types";

export type FoundryExportInput = {
  hero: Hero;
  inventory: HeroInventoryItem[];
  spells: HeroSpellRow[];
  playerName?: string | null;
};

function juegoOf(system: GameSystemId): "alme" | "clme" {
  return system === "cronicas" ? "clme" : "alme";
}

function findClass(system: GameSystemId, klass: string | null): ClassDef | undefined {
  const bundle = getBundle(system);
  if (!klass) return undefined;
  return (
    bundle.classes.find((c) => c.id === klass || c.name === klass) ??
    bundle.classes.find((c) => c.name.toLowerCase() === klass.toLowerCase())
  );
}

function equipoTipo(kind: string): { codigo: string; texto: string } {
  if (kind === "weapon") return { codigo: "2", texto: "Armas" };
  if (kind === "armor" || kind === "shield") return { codigo: "1", texto: "Armaduras" };
  return { codigo: "3", texto: "Equipo" };
}

/** Construye el documento rpgutilities v3 a partir de la ficha Liga. */
export function heroToFoundryJson(input: FoundryExportInput): Record<string, unknown> {
  const { hero, inventory, spells, playerName } = input;
  const system = resolveGameSystem(hero.game_system);
  const juego = juegoOf(system);
  const cls = findClass(system, hero.class);
  const sheet = (hero.sheet ?? {}) as {
    last_level_up?: { hp_roll?: number };
  };
  const abilities = resolveHeroAbilities(hero);
  const features = abilities.classFeatures;

  const caracteristicas = {
    fue: hero.attr_str,
    des: hero.attr_dex,
    con: hero.attr_con,
    int: hero.attr_int,
    sab: hero.attr_wis,
    car: hero.attr_cha,
  };

  const primarias = {
    fue: !!cls?.primaries?.includes("str"),
    des: !!cls?.primaries?.includes("dex"),
    con: !!cls?.primaries?.includes("con"),
    int: !!cls?.primaries?.includes("int"),
    sab: !!cls?.primaries?.includes("wis"),
    car: !!cls?.primaries?.includes("cha"),
  };

  const pg: number[] = [];
  const approx = Math.max(1, hero.level - 1);
  const per = Math.max(1, Math.round((hero.hp_max - Math.max(1, cls?.hitDie ?? 6)) / Math.max(1, approx)));
  pg.push(Math.min(cls?.hitDie ?? 8, hero.hp_max));
  for (let i = 1; i < hero.level; i++) pg.push(per);

  const equipo = inventory.map((item, idx) => {
    const stats = (item.stats ?? {}) as { damage?: string; acBonus?: number; acAme?: number; costGold?: number };
    return {
      id: idx + 1,
      nombre: item.name,
      cantidad: item.qty,
      descripcion: item.notes,
      tipo: equipoTipo(item.kind),
      coste: stats.costGold ?? null,
      peso: null,
      dano: stats.damage ?? null,
      esArma: item.kind === "weapon",
      esArmaCC: item.kind === "weapon",
      alcanceBase: null,
      ca: stats.acAme ?? stats.acBonus ?? null,
      ataque: null,
      ve: null,
      capacidad: null,
      bonificadorMagico: null,
      propiedadesMagicas: [],
      catalog_id: item.catalog_id,
    };
  });

  const conjuros = spells.map((s) => {
    const def = findSpell(system, s.catalog_id);
    return {
      id: s.catalog_id,
      nombre: def?.name ?? s.catalog_id,
      nivel: def?.level ?? 1,
      preparado: s.prepared,
      descripcion: def?.description ?? null,
    };
  });

  const especie =
    system === "cronicas" && hero.ancestry
      ? {
          nombre: hero.ancestry,
          rasgos: abilities.speciesAll,
        }
      : null;

  return {
    formatoVersion: 3,
    id: null,
    personaje: hero.name,
    jugador: playerName ?? null,
    juego,
    nivel: hero.level,
    origen: null,
    alineamiento: hero.alignment,
    altura: null,
    peso: null,
    sexo: null,
    edad: null,
    cabello: null,
    ojos: null,
    marcas: null,
    descripcion: hero.appearance,
    historia: hero.backstory,
    notas: null,
    caracteristicas,
    primarias,
    pg,
    idiomas: [],
    otrasHabilidades: features.map((t) => ({ nombre: t, nivel: null })),
    habilidadesExtendidas: [],
    tesoro: {
      mpl: null,
      mo: hero.gold,
      me: null,
      mp: null,
      mc: null,
    },
    reglas: {
      caPositiva: system === "cronicas",
      habilidadesExtendidas: false,
      maestrias: false,
    },
    armaEntrenamiento: null,
    armaEspecializacion: null,
    formasSalvajes: [],
    clase: {
      reqFue: cls?.minAttrs?.str ?? null,
      reqDes: cls?.minAttrs?.dex ?? null,
      reqCon: cls?.minAttrs?.con ?? null,
      reqInt: cls?.minAttrs?.int ?? null,
      reqSab: cls?.minAttrs?.wis ?? null,
      reqCar: cls?.minAttrs?.cha ?? null,
      dg: cls?.hitDie ?? 8,
      nivelMaximo: cls?.maxLevel ?? 20,
      reqLibroConjuros: !!(cls?.spellLists?.length),
      habilidadesEspeciales: features.map((t, i) => ({
        codigo: String(i + 1),
        texto: t,
        descripcion: t,
      })),
      movBase: 30,
      movCombate: 10,
      movCarrera: 60,
      movCargado: 15,
      cargaMaxima: 40,
      iniciativa: null,
      ataqueDistancia: null,
      tsVenenos: null,
      tsVaritas: null,
      tsParalisis: null,
      tsAliento: null,
      tsConjuros: null,
      ataqueTipo: { codigo: "2", texto: "Bueno", descripcion: "Bueno" },
      fuentes: [],
      slug: cls?.id ?? hero.class,
      juego,
      armasPermitidasModo: cls?.weaponMode ?? null,
      armasPermitidas: cls?.weapons ?? null,
      numCaracteristicasPrincipales: cls?.primaries?.length ?? null,
      caracteristicasPrincipalesElegibles: cls?.primaries ?? null,
      id: null,
      nombre: cls?.name ?? hero.class,
      descripcion: cls?.notes ?? null,
      habilidadesClase: null,
      origenesFiltro: [],
      nivelActual: {
        nivel: hero.level,
        px: hero.xp,
        dg: cls?.hitDie ?? null,
        tsVenenos: null,
        tsVaritas: null,
        tsParalisis: null,
        tsAliento: null,
        tsConjuros: null,
        conjurosN0: null,
        conjurosN1: null,
        conjurosN2: null,
        conjurosN3: null,
        conjurosN4: null,
        conjurosN5: null,
        conjurosN6: null,
        conjurosN7: null,
        conjurosN8: null,
        conjurosN9: null,
        baPropio: null,
        modifCA: null,
        modifMov: null,
        danoMistico: null,
        danoMisticoSecundario: null,
        puntosMaestria: null,
        habilidadesEspeciales: [],
        id: null,
        habilidades: [],
        ataqueCA: null,
      },
    },
    especie,
    conjuros,
    equipo,
    privado: false,
    creadoEn: hero.created_at,
    liga: {
      heroId: hero.id,
      game_system: system,
      ca: hero.ac,
      pgActuales: hero.hp,
      pgMax: hero.hp_max,
      mods: {
        fue: attrModFor(system, hero.attr_str),
        des: attrModFor(system, hero.attr_dex),
        con: attrModFor(system, hero.attr_con),
        int: attrModFor(system, hero.attr_int),
        sab: attrModFor(system, hero.attr_wis),
        car: attrModFor(system, hero.attr_cha),
      },
    },
  };
}

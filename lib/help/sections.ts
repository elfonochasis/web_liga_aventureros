/** Copy de ayuda contextual por sección (botón ?). */
export type HelpSection = { title: string; body: string };

export const HELP_SECTIONS: Record<string, HelpSection> = {
  tutorial: {
    title: "Tutorial",
    body: "Pasos según tu rol (visitante, jugador, director o Consejo). La consola distingue recibidor y hub de liga; los Directores cambian de vista con el interruptor Jugador/Director.",
  },
  cuenta: {
    title: "Mi cuenta",
    body: "Aquí gestionas tu perfil, revisas héroes, compañías y las ligas en las que estás inscrito. Usa el menú del avatar en la consola inferior para volver en cualquier momento.",
  },
  cuenta_perfil: {
    title: "Perfil",
    body: "Nombre visible, imagen de perfil (recorte y WebP), bio, cambio de contraseña y solicitud de borrado de cuenta. El rango lo concede el Consejo.",
  },
  cuenta_heroes: {
    title: "Tus héroes",
    body: "Acceso rápido a las fichas que has forjado. Para inventario, conjuros y subidas de nivel entra en cada héroe o en Mis héroes.",
  },
  cuenta_companias: {
    title: "Compañías",
    body: "Mesas a las que perteneces. Desde la ficha pública de la compañía ves inscritos, reclutamiento y ligas.",
  },
  cuenta_ligas: {
    title: "Ligas inscritas",
    body: "Solo aparecen ligas con inscripción aprobada de tu compañía. El estado indica si aún hay inscripción, está en curso o ya finalizó.",
  },
  cuenta_notificaciones: {
    title: "Notificaciones",
    body: "Avisos internos (sin tiempo real): misiones despachadas, validaciones, inscripciones y decisiones del Consejo. Se actualizan al recargar o navegar.",
  },
  jugador: {
    title: "Mis héroes",
    body: "Panel del aventurero: forja, compañías y misiones. Un héroe validado no se edita hasta que el Director abra la hoja o se selle el informe de la misión.",
  },
  director: {
    title: "Mesa del Director",
    body: "Gestiona compañías, valida hojas, abre edición si el jugador lo pide, recibe misiones del Consejo y sella informes (tras validar se reabre la edición de supervivientes).",
  },
  admin: {
    title: "Consejo",
    body: "Administración de la Liga: convocatorias, usuarios, informes pendientes y catálogos de reglas.",
  },
  admin_ligas: {
    title: "Ligas",
    body: "Crea o edita convocatorias. Puedes partir de un preset, definir packs de equipo, despachar aventuras y revisar estadísticas.",
  },
  admin_packs: {
    title: "Packs de equipo",
    body: "Kits iniciales de la liga. Arrastra objetos del catálogo o aplica un preset global. En modo «solo packs» la forja obliga a elegir uno.",
  },
  admin_reglas: {
    title: "Catálogo de reglas",
    body: "Armas, armaduras, equipo, magia, conjuros, clases y especies. Cada entrada puede llevar un icono de game-icons personalizable.",
  },
  forja: {
    title: "Forja de héroe",
    body: "Elige sistema, clase, especie, atributos y equipo (libre, pack de liga o kit preset). Al terminar, tu Director validará la hoja si hace falta.",
  },
  tienda: {
    title: "Tienda de liga",
    body: "Compras y ventas con los precios y stock que fija el Consejo. Solo activa si la liga tiene tienda habilitada.",
  },
  ligas_public: {
    title: "Ligas",
    body: "Convocatorias abiertas y en curso. Entra en cada una para ver edicto, aventuras, clasificación y, si aplica, tienda o forja vinculada.",
  },
  stats: {
    title: "Estadísticas",
    body: "Resumen de participación, caídos y valoraciones. El rating medio se calcula por gesta (varios autores no inflan el peso de un informe).",
  },
};

export function getHelp(key: string | undefined | null): HelpSection | null {
  if (!key) return null;
  return HELP_SECTIONS[key] ?? null;
}

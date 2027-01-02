/**
 * Nombres de cada sitio de la web. Una sola fuente para la cabecera, la barra de móvil,
 * las migas de pan, el plano de la mazmorra y las cubiertas: cada sitio se llama igual en todas partes.
 */
export const SECTIONS = {
  inicio: { label: "Inicio", href: "/", description: "Portada de la Liga y lo último que ha pasado" },
  ligas: { label: "Ligas", href: "/ligas", description: "Temporadas de juego: inscripción, aventuras y resultados" },
  companias: { label: "Compañías", href: "/mesas", description: "Directorio de compañías y grupos que buscan jugadores" },
  clasificacion: { label: "Clasificación", href: "/fama", description: "Héroes y compañías ordenados por puntos en cada liga" },
  caidos: { label: "Caídos", href: "/fama?tab=cementerio", description: "Los héroes que murieron en el camino" },
  novedades: { label: "Novedades", href: "/cronicas", description: "Crónicas de la Liga y actividad reciente" },
  actividad: { label: "Actividad", href: "/gestas", description: "Lo último: informes validados, héroes nuevos y caídos" },
  tutorial: { label: "Tutorial", href: "/tutorial", description: "Cómo funciona la Liga, paso a paso" },
  compendio: { label: "Compendio", href: "/compendio", description: "Equipo, conjuros, clases y especies de cada reglamento" },
  entrar: { label: "Entrar", href: "/login", description: "Entra con tu cuenta o crea una" },
  misHeroes: { label: "Mis héroes", href: "/jugador", description: "Tus personajes, tus compañías y tus ligas" },
  dirigir: { label: "Dirigir", href: "/director", description: "Compañías que diriges: validar héroes e informes" },
  administrar: { label: "Administrar", href: "/admin", description: "Ligas, usuarios, reglas, informes y crónicas" },
  cuenta: { label: "Cuenta", href: "/cuenta", description: "Perfil, avisos y preferencias" },
} as const;

export type SectionId = keyof typeof SECTIONS;

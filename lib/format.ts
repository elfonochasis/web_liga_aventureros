import type {
  DirectorRequestStatus,
  EntryStatus,
  HeroStatus,
  InventoryKind,
  LeagueStatus,
  ReportStatus,
  Role,
} from "./types";

export const roleLabel: Record<Role, string> = {
  admin: "Administrador",
  director: "Director",
  jugador: "Aventurero",
};

/** Etiquetas en castellano para tipos de inventario / catálogo. */
export const inventoryKindLabel: Record<InventoryKind, string> = {
  weapon: "Arma",
  armor: "Armadura",
  shield: "Escudo",
  gear: "Equipo",
  magic: "Mágico",
  custom: "Personalizado",
};

export function inventoryKindText(kind: string | null | undefined): string {
  if (!kind) return "Equipo";
  return inventoryKindLabel[kind as InventoryKind] ?? kind;
}

export const heroStatusLabel: Record<HeroStatus, string> = {
  activo: "En activo",
  retirado: "Retirado",
  caido: "Caído en combate",
};

export const leagueStatusLabel: Record<LeagueStatus, string> = {
  borrador: "En preparación",
  inscripcion: "Inscripción abierta",
  en_curso: "En curso",
  finalizada: "Finalizada",
};

export const reportStatusLabel: Record<ReportStatus, string> = {
  pendiente: "Pendiente",
  validado: "Validado",
  rechazado: "Anulado",
};

export const entryStatusLabel: Record<EntryStatus, string> = {
  pendiente: "Pendiente",
  aprobada: "Aprobada",
  rechazada: "Rechazada",
};

export const directorRequestStatusLabel: Record<DirectorRequestStatus, string> = {
  pendiente: "Pendiente",
  aprobada: "Aprobada",
  rechazada: "Rechazada",
};

export function fmtDate(d: string | null | undefined, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" }) {
  if (!d) return "—";
  const date = new Date(d.length === 10 ? `${d}T12:00:00` : d);
  return new Intl.DateTimeFormat("es-ES", { ...opts, timeZone: "Europe/Madrid" }).format(date);
}

export function fmtNum(n: number | string | null | undefined, digits = 0) {
  const v = Number(n ?? 0);
  return new Intl.NumberFormat("es-ES", { maximumFractionDigits: digits }).format(v);
}

export function slugify(s: string) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 80);
}

/** Lee un campo de texto de un FormData (null si vacío). */
export function str(fd: FormData, key: string): string | null {
  const v = fd.get(key);
  if (typeof v !== "string") return null;
  const t = v.trim();
  return t === "" ? null : t;
}

export function num(fd: FormData, key: string, fallback = 0): number {
  const v = Number(str(fd, key) ?? fallback);
  return Number.isFinite(v) ? v : fallback;
}

/**
 * Solo permite rutas internas relativas (anti open-redirect).
 * Acepta query y hash; rechaza protocol-relative (`//…`), backslash y URLs absolutas.
 */
export function safePath(path: string | null | undefined, fallback = "/"): string {
  if (!path) return fallback;
  const t = path.trim();
  if (!t.startsWith("/") || t.startsWith("//")) return fallback;
  if (/[\u0000-\u001f\\]/.test(t)) return fallback;
  // Bloquea esquemas embebidos tras decodificar (%2f%2f, javascript:, etc.).
  try {
    const decoded = decodeURIComponent(t);
    if (decoded.startsWith("//") || /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(decoded)) return fallback;
  } catch {
    return fallback;
  }
  return t;
}


/** Solo URLs http(s) absolutas; bloquea javascript: y similares. */
export function safeHttpUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    if (u.protocol === "https:" || u.protocol === "http:") return url;
  } catch {
    return null;
  }
  return null;
}

/** Lee `back` de un FormData y lo sanitiza; si falta o es inválido, usa fallback. */
export function formBack(fd: FormData, fallback: string): string {
  return safePath(str(fd, "back"), fallback);
}

/** Construye una URL con mensaje flash. */
export function withMsg(path: string, kind: "ok" | "err", msg: string) {
  const safe = safePath(path, "/");
  // El mensaje va antes del ancla: «/cuenta#dirigir» → «/cuenta?ok=…#dirigir».
  const [base, hash] = safe.split("#", 2);
  const sep = base.includes("?") ? "&" : "?";
  return `${base}${sep}${kind}=${encodeURIComponent(msg)}${hash ? `#${hash}` : ""}`;
}

/** Evita «Dir. Dir. Nombre» cuando el display_name ya trae el título. */
export function directorLabel(name: string | null | undefined) {
  const n = name?.trim();
  if (!n) return "—";
  return /^dir\.\s+/i.test(n) ? n : `Dir. ${n}`;
}

/** Nombre sin el prefijo Dir. para frases del tipo «Dirigida por …». */
export function directorPersonName(name: string | null | undefined) {
  const n = name?.trim();
  if (!n) return "—";
  return n.replace(/^dir\.\s+/i, "") || n;
}

/** Traduce errores técnicos de Supabase a mensajes comprensibles. */
export function humanError(message: string) {
  if (/row-level security/i.test(message)) return "Los guardianes te cierran el paso: no tienes permiso para hacer eso.";
  if (/duplicate key/i.test(message)) return "Ya existe un registro con ese nombre o identificador.";
  if (/violates foreign key/i.test(message)) return "No se puede: hay otros registros que dependen de este.";
  if (/check constraint/i.test(message)) return "Algún valor no es válido (¿números negativos?).";
  return message;
}

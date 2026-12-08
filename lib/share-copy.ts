/**
 * Textos para compartir en Telegram / WhatsApp / X / nativo.
 * Voz de la Marca: concreto, sin plantillas vacías.
 */
import { clipText } from "@/lib/rules/display";

export type SharePayload = {
  title: string;
  /** Cuerpo largo (Telegram / WhatsApp / clipboard). */
  text: string;
  /** Variante corta (~260) para X. */
  textX: string;
};

function pack(title: string, text: string): SharePayload {
  const t = text.trim();
  return { title, text: t, textX: clipText(t, 260) };
}

const SIGN = "— Liga de Aventureros · La Marca del Este";

export function shareLeague(opts: {
  name: string;
  tagline?: string | null;
  systemLabel?: string | null;
}): SharePayload {
  const bits = [opts.name];
  if (opts.tagline) bits.push(opts.tagline);
  if (opts.systemLabel) bits.push(opts.systemLabel);
  bits.push("Convocatoria abierta en la Liga.");
  bits.push(SIGN);
  return pack(opts.name, bits.join("\n"));
}

export function shareGesta(opts: {
  title: string;
  groupName?: string | null;
  leagueName?: string | null;
  detail?: string | null;
}): SharePayload {
  const bits = [opts.title];
  if (opts.groupName) bits.push(`Compañía ${opts.groupName}`);
  if (opts.leagueName) bits.push(`Liga ${opts.leagueName}`);
  if (opts.detail) bits.push(opts.detail);
  bits.push(SIGN);
  return pack(opts.title, bits.join("\n"));
}

export function shareGestasWall(): SharePayload {
  return pack(
    "Muro de gestas",
    ["Gestas validadas de la Liga de Aventureros.", "Lee lo que las mesas han dejado escrito.", SIGN].join("\n"),
  );
}

export function shareHero(opts: {
  name: string;
  className?: string | null;
  ancestry?: string | null;
  groupName?: string | null;
  status?: string | null;
}): SharePayload {
  const who = [opts.ancestry, opts.className].filter(Boolean).join(" · ");
  const bits = [opts.name];
  if (who) bits.push(who);
  if (opts.groupName) bits.push(`de ${opts.groupName}`);
  if (opts.status === "caido") bits.push("Caído en combate.");
  else if (opts.status === "retirado") bits.push("Retirado de las sendas.");
  bits.push(SIGN);
  return pack(opts.name, bits.join("\n"));
}

export function shareGroup(opts: {
  name: string;
  motto?: string | null;
  place?: string | null;
  directorName?: string | null;
}): SharePayload {
  const bits = [`Compañía ${opts.name}`];
  if (opts.motto) bits.push(`«${opts.motto}»`);
  if (opts.place) bits.push(opts.place);
  if (opts.directorName) bits.push(`Director: ${opts.directorName}`);
  bits.push(SIGN);
  return pack(opts.name, bits.join("\n"));
}

export function shareCronica(opts: { title: string; excerpt?: string | null }): SharePayload {
  const bits = [opts.title];
  if (opts.excerpt) bits.push(clipText(opts.excerpt, 180));
  bits.push(SIGN);
  return pack(opts.title, bits.join("\n"));
}

export function shareRecruitment(opts: {
  title: string;
  kind: "company_seeking_players" | "player_seeking_table";
  modality: string;
  region?: string | null;
  slots?: number | null;
}): SharePayload {
  const kindLabel =
    opts.kind === "company_seeking_players" ? "Mesa buscando aventureros" : "Aventurero buscando mesa";
  const bits = [kindLabel, opts.title, `Modalidad: ${opts.modality}`];
  if (opts.region) bits.push(opts.region);
  if (opts.slots) bits.push(`${opts.slots} plaza${opts.slots === 1 ? "" : "s"}`);
  bits.push(SIGN);
  return pack(opts.title, bits.join("\n"));
}

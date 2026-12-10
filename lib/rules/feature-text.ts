/**
 * Formato de rasgos en admin / seeds: «Título corto | Descripción larga».
 * Si no hay pipe, se infiere el título de la primera frase.
 */
export type ParsedFeatureText = {
  name: string;
  description: string;
};

/** Separa título y descripción de una línea de rasgo. */
export function parseFeatureLine(raw: string): ParsedFeatureText {
  const text = String(raw ?? "").trim();
  if (!text) return { name: "", description: "" };

  const pipe = text.split(/\s*\|\s*/);
  if (pipe.length >= 2 && pipe[0].trim()) {
    const name = pipe[0].trim().slice(0, 80);
    const description = pipe.slice(1).join(" | ").trim() || name;
    return { name, description };
  }

  const stop = text.search(/[.。:;]/);
  if (stop > 8 && stop < 64) {
    const name = text.slice(0, stop).trim();
    return { name: name.slice(0, 80), description: text };
  }

  if (text.length <= 80) return { name: text, description: text };
  const cut = text.slice(0, 72);
  const sp = cut.lastIndexOf(" ");
  const name = `${(sp > 24 ? cut.slice(0, sp) : cut).trim()}…`;
  return { name: name.slice(0, 80), description: text };
}

/** Serializa de nuevo a línea admin (solo si título ≠ descripción). */
export function formatFeatureLine(name: string, description: string): string {
  const n = name.trim();
  const d = description.trim();
  if (!n) return d;
  if (!d || n === d) return n;
  if (d.startsWith(n) && (d.length === n.length || /[.。:;]/.test(d[n.length] ?? ""))) return d;
  return `${n} | ${d}`;
}

/** Atajo de seeds: título corto + descripción larga. */
export function feat(title: string, description: string): string {
  return formatFeatureLine(title, description);
}

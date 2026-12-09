/**
 * Sanitiza HTML de usuario antes de inyectarlo en el DOM (RichText).
 * Usa `sanitize-html` (sin jsdom) para evitar fallos ESM en Node 20+/Vercel.
 */
import sanitize from "sanitize-html";

/** Etiquetas permitidas: alineadas con la salida de TipTap / menciones. */
const ALLOWED_TAGS = [
  "p",
  "br",
  "strong",
  "em",
  "u",
  "h2",
  "h3",
  "h4",
  "ul",
  "ol",
  "li",
  "a",
  "table",
  "thead",
  "tbody",
  "tr",
  "th",
  "td",
  "blockquote",
  "span",
] as const;

export function sanitizeHtml(html: string): string {
  return sanitize(html, {
    allowedTags: [...ALLOWED_TAGS],
    allowedAttributes: {
      a: ["href", "name", "target", "rel", "class", "data-type", "data-id", "data-label"],
      span: ["class", "data-type", "data-id", "data-label"],
      "*": ["class"],
    },
    allowedSchemes: ["http", "https", "mailto"],
    allowProtocolRelative: false,
    transformTags: {
      a: sanitize.simpleTransform("a", { rel: "noopener noreferrer" }),
    },
  });
}

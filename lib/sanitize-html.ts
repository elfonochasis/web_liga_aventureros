import DOMPurify from "isomorphic-dompurify";

/** Etiquetas permitidas al renderizar HTML guardado por el editor enriquecido. */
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

const ALLOWED_ATTR = ["href", "data-type", "data-id", "data-label", "class"] as const;

/**
 * Sanitiza HTML de usuario antes de inyectarlo en el DOM (RichText).
 * Lista blanca alineada con la salida de TipTap / menciones.
 */
export function sanitizeHtml(html: string): string {
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: [...ALLOWED_TAGS],
    ALLOWED_ATTR: [...ALLOWED_ATTR],
  });
}
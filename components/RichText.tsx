import type { ReactNode } from "react";
import { sanitizeHtml } from "@/lib/sanitize-html";

function looksLikeHtml(text: string): boolean {
  return text.trimStart().startsWith("<");
}

/**
 * Renderizador de contenido enriquecido:
 * - HTML (TipTap): sanitizado vía DOMPurify en `.rich-html`.
 * - Texto legacy: markdown ligero (##, listas, **negrita**, *cursiva*).
 */
export function RichText({ text, dropCap = false }: { text: string | null | undefined; dropCap?: boolean }) {
  if (!text) return null;

  if (looksLikeHtml(text)) {
    const safe = sanitizeHtml(text);
    const cap = dropCap ? " drop-cap" : "";
    return <div className={`rich-html${cap}`} dangerouslySetInnerHTML={{ __html: safe }} />;
  }

  return <MarkdownLight text={text} dropCap={dropCap} />;
}

function MarkdownLight({ text, dropCap }: { text: string; dropCap: boolean }) {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let para: string[] = [];
  let list: string[] = [];
  let first = true;

  const flushPara = () => {
    if (para.length) {
      blocks.push(
        <p key={blocks.length} className={dropCap && first ? "drop-cap" : undefined}>
          {inline(para.join(" "))}
        </p>,
      );
      first = false;
      para = [];
    }
  };
  const flushList = () => {
    if (list.length) {
      blocks.push(
        <ul key={blocks.length}>
          {list.map((li, i) => (
            <li key={i}>{inline(li)}</li>
          ))}
        </ul>,
      );
      list = [];
    }
  };

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) {
      flushPara();
      flushList();
    } else if (line.startsWith("### ")) {
      flushPara();
      flushList();
      blocks.push(<h4 key={blocks.length}>{inline(line.slice(4))}</h4>);
    } else if (line.startsWith("## ") || line.startsWith("# ")) {
      flushPara();
      flushList();
      blocks.push(<h3 key={blocks.length}>{inline(line.replace(/^#+\s/, ""))}</h3>);
    } else if (/^[-*•]\s/.test(line)) {
      flushPara();
      list.push(line.replace(/^[-*•]\s/, ""));
    } else {
      flushList();
      para.push(line);
    }
  }
  flushPara();
  flushList();
  return <>{blocks}</>;
}

function inline(s: string): ReactNode[] {
  const parts = s.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((p, i) => {
    if (p.startsWith("**") && p.endsWith("**")) return <strong key={i}>{p.slice(2, -2)}</strong>;
    if (p.startsWith("*") && p.endsWith("*") && p.length > 2) return <em key={i}>{p.slice(1, -1)}</em>;
    return p;
  });
}
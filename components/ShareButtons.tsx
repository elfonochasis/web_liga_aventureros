"use client";

import { useEffect, useState } from "react";

/** Botones para compartir en redes / Telegram / copiar enlace. */
export function ShareButtons({
  url,
  title,
  text,
}: {
  url: string;
  title: string;
  text?: string;
}) {
  const [copied, setCopied] = useState(false);
  const [canNative, setCanNative] = useState(false);
  const encoded = encodeURIComponent(url);
  const shareText = encodeURIComponent(text || title);

  useEffect(() => {
    setCanNative(typeof navigator !== "undefined" && typeof navigator.share === "function");
  }, []);

  async function nativeShare() {
    try {
      await navigator.share({ title, text: text || title, url });
    } catch {
      /* cancelado */
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Compartir">
      <span className="label">Compartir</span>
      {canNative && (
        <button type="button" className="btn btn-ghost btn-sm" onClick={nativeShare}>
          Enviar…
        </button>
      )}
      <a
        className="btn btn-ghost btn-sm"
        href={`https://t.me/share/url?url=${encoded}&text=${shareText}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        Telegram
      </a>
      <a
        className="btn btn-ghost btn-sm"
        href={`https://wa.me/?text=${shareText}%20${encoded}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        WhatsApp
      </a>
      <a
        className="btn btn-ghost btn-sm"
        href={`https://twitter.com/intent/tweet?url=${encoded}&text=${shareText}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        X
      </a>
      <button type="button" className="btn btn-ghost btn-sm" onClick={copy}>
        {copied ? "¡Copiado!" : "Copiar enlace"}
      </button>
    </div>
  );
}

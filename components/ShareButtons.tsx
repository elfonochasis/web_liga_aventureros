"use client";

import { useEffect, useState } from "react";

/** Botones para compartir: Telegram, WhatsApp, X, nativo y copiar texto+URL. */
export function ShareButtons({
  url,
  title,
  text,
  textX,
}: {
  url: string;
  title: string;
  text?: string;
  /** Variante corta para X; si falta, se usa text/title. */
  textX?: string;
}) {
  const [copied, setCopied] = useState(false);
  const [canNative, setCanNative] = useState(false);
  const body = (text || title).trim();
  const short = (textX || body).trim();
  const encodedUrl = encodeURIComponent(url);
  const encodedBody = encodeURIComponent(body);
  const encodedShort = encodeURIComponent(short);

  useEffect(() => {
    setCanNative(typeof navigator !== "undefined" && typeof navigator.share === "function");
  }, []);

  async function nativeShare() {
    try {
      await navigator.share({ title, text: body, url });
    } catch {
      /* cancelado */
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(`${body}\n${url}`);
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
        href={`https://t.me/share/url?url=${encodedUrl}&text=${encodedBody}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        Telegram
      </a>
      <a
        className="btn btn-ghost btn-sm"
        href={`https://wa.me/?text=${encodedBody}%0A${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        WhatsApp
      </a>
      <a
        className="btn btn-ghost btn-sm"
        href={`https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedShort}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        X
      </a>
      <button type="button" className="btn btn-ghost btn-sm" onClick={copy}>
        {copied ? "¡Copiado!" : "Copiar"}
      </button>
    </div>
  );
}

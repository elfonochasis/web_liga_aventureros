"use client";

/**
 * Un solo botón «Compartir» con desplegable: nativo, redes, copiar e imagen OG.
 */
import { useEffect, useLayoutEffect, useRef, useState } from "react";

export type ShareCardType = "hero" | "group" | "league" | "gesta" | "cronica" | "recruit";

export function ShareMenu({
  url,
  title,
  text,
  textX,
  cardType,
  cardId,
}: {
  url: string;
  title: string;
  text?: string;
  textX?: string;
  cardType?: ShareCardType;
  cardId?: string;
}) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [canNative, setCanNative] = useState(false);
  const [placeRight, setPlaceRight] = useState(false);
  const [placeUp, setPlaceUp] = useState(false);
  const [menuMaxHeight, setMenuMaxHeight] = useState<number | undefined>();
  const root = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const body = (text || title).trim();
  const short = (textX || body).trim();
  const encodedUrl = encodeURIComponent(url);
  const encodedBody = encodeURIComponent(body);
  const encodedShort = encodeURIComponent(short);
  const cardUrl =
    cardType && cardId
      ? `/og/card?type=${encodeURIComponent(cardType)}&id=${encodeURIComponent(cardId)}`
      : `/og?title=${encodeURIComponent(title)}&subtitle=${encodeURIComponent(short.slice(0, 120))}`;

  useEffect(() => {
    setCanNative(typeof navigator !== "undefined" && typeof navigator.share === "function");
  }, []);

  useLayoutEffect(() => {
    if (!open) {
      setPlaceUp(false);
      setMenuMaxHeight(undefined);
      return;
    }
    const placeMenu = () => {
      const el = root.current;
      const menu = panel.current;
      if (!el || !menu) return;
      const rect = el.getBoundingClientRect();
      // En móvil/centro: abre hacia el lado con más espacio para no salir del viewport.
      setPlaceRight(rect.left > window.innerWidth / 2);
      const hud = document.querySelector(".hud");
      const floor = hud
        ? Math.min(window.innerHeight, hud.getBoundingClientRect().top)
        : window.innerHeight;
      const gap = 8;
      // Medir la altura real: el umbral fijo de 280px recortaba el primer ítem al abrir hacia arriba.
      const prevMax = menu.style.maxHeight;
      menu.style.maxHeight = "none";
      const needed = menu.scrollHeight;
      menu.style.maxHeight = prevMax;
      const spaceBelow = Math.max(0, floor - rect.bottom - gap);
      const spaceAbove = Math.max(0, rect.top - gap);
      const openUp =
        spaceBelow < needed && (spaceAbove >= needed || spaceAbove > spaceBelow);
      const available = openUp ? spaceAbove : spaceBelow;
      setPlaceUp(openUp);
      setMenuMaxHeight(available < needed ? available : undefined);
    };
    placeMenu();
    window.addEventListener("resize", placeMenu);
    window.addEventListener("scroll", placeMenu, true);
    return () => {
      window.removeEventListener("resize", placeMenu);
      window.removeEventListener("scroll", placeMenu, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDoc);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function nativeShare() {
    try {
      await navigator.share({ title, text: body, url });
      setOpen(false);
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

  async function downloadImage() {
    try {
      const res = await fetch(cardUrl);
      const blob = await res.blob();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `${title.replace(/[^\w\-]+/g, "_").slice(0, 40) || "marca"}.png`;
      a.click();
      URL.revokeObjectURL(a.href);
      setOpen(false);
    } catch {
      window.open(cardUrl, "_blank");
    }
  }

  return (
    <div className="share-menu relative inline-block" ref={root}>
      <button
        type="button"
        className="btn btn-sm"
        aria-expanded={open}
        aria-haspopup="menu"
        aria-controls="share-menu-panel"
        onClick={() => setOpen((v) => !v)}
      >
        Compartir
      </button>
      {open && (
        <div
          id="share-menu-panel"
          ref={panel}
          className={`share-menu__panel absolute z-[70] min-w-[12rem] border-2 border-stone-light bg-parchment p-2 shadow-[0_10px_30px_rgb(43_30_20/.18)] ${
            placeRight ? "right-0 left-auto" : "left-0 right-auto"
          } ${placeUp ? "bottom-full mb-2" : "mt-2"}`}
          style={menuMaxHeight != null ? { maxHeight: menuMaxHeight } : undefined}
          role="menu"
        >
          {canNative && (
            <button type="button" className="btn btn-ghost btn-sm mb-1 w-full justify-start" role="menuitem" onClick={nativeShare}>
              Enviar…
            </button>
          )}
          <a
            className="btn btn-ghost btn-sm mb-1 w-full justify-start"
            role="menuitem"
            href={`https://t.me/share/url?url=${encodedUrl}&text=${encodedBody}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            Telegram
          </a>
          <a
            className="btn btn-ghost btn-sm mb-1 w-full justify-start"
            role="menuitem"
            href={`https://wa.me/?text=${encodedBody}%0A${encodedUrl}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            WhatsApp
          </a>
          <a
            className="btn btn-ghost btn-sm mb-1 w-full justify-start"
            role="menuitem"
            href={`https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedShort}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            X
          </a>
          <a
            className="btn btn-ghost btn-sm mb-1 w-full justify-start"
            role="menuitem"
            href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            Facebook
          </a>
          <a
            className="btn btn-ghost btn-sm mb-1 w-full justify-start"
            role="menuitem"
            href={`https://www.reddit.com/submit?url=${encodedUrl}&title=${encodeURIComponent(title)}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            Reddit
          </a>
          <button type="button" className="btn btn-ghost btn-sm mb-1 w-full justify-start" role="menuitem" onClick={copy}>
            {copied ? "¡Copiado!" : "Copiar enlace"}
          </button>
          <a
            className="btn btn-ghost btn-sm mb-1 w-full justify-start"
            role="menuitem"
            href={cardUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            Ver imagen
          </a>
          <button type="button" className="btn btn-ghost btn-sm w-full justify-start" role="menuitem" onClick={downloadImage}>
            Descargar imagen
          </button>
        </div>
      )}
    </div>
  );
}

/** @deprecated Prefer ShareMenu */
export { ShareMenu as ShareButtons };

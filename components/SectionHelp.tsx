"use client";

import { useEffect, useId, useRef, useState } from "react";
import { getHelp } from "@/lib/help/sections";

/** Botón ? con popover de ayuda para la sección. */
export function SectionHelp({ helpKey, className = "" }: { helpKey: string; className?: string }) {
  const help = getHelp(helpKey);
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const pid = useId();

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!help) return null;

  return (
    <div className={`section-help ${className}`} ref={root}>
      <button
        type="button"
        className="section-help__btn"
        aria-expanded={open}
        aria-controls={pid}
        aria-label={`Ayuda: ${help.title}`}
        onClick={() => setOpen((v) => !v)}
      >
        ?
      </button>
      {open && (
        <div className="section-help__pop" id={pid} role="dialog" aria-label={help.title}>
          <h3>{help.title}</h3>
          <p>{help.body}</p>
        </div>
      )}
    </div>
  );
}

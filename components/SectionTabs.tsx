"use client";

import { useEffect, useState, type ReactNode } from "react";

export type SectionTab = {
  id: string;
  label: string;
  content: ReactNode;
};

/**
 * Pestañas de sección para fichas largas.
 * El hash de la URL (#hoja, #equipo…) permite enlazar una sección concreta.
 */
export function SectionTabs({
  tabs,
  label = "Secciones",
  below,
}: {
  tabs: SectionTab[];
  label?: string;
  /** Contenido que se pega con las pestañas al hacer scroll (p. ej. PG/CA y atributos). */
  below?: ReactNode;
}) {
  const ids = tabs.map((t) => t.id).join("|");
  const firstId = tabs[0]?.id ?? "";
  const [active, setActive] = useState(firstId);

  // useState solo usa el valor inicial en el montaje: si `tabs` cambia y el id
  // activo ya no existe, se corrige durante el render (patrón recomendado por React).
  const selected = tabs.some((t) => t.id === active) ? active : firstId;
  if (selected !== active) setActive(selected);

  useEffect(() => {
    const allowed = ids ? ids.split("|") : [];
    const sync = () => {
      const hash = window.location.hash.replace(/^#/, "");
      if (hash && allowed.includes(hash)) setActive(hash);
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, [ids]);

  if (tabs.length === 0) return null;

  const nav = (
    <nav className="section-tabs quiet-tabs" aria-label={label}>
      {tabs.map((t) => {
        const on = selected === t.id;
        return (
          <button
            key={t.id}
            type="button"
            className={`quiet-tab ${on ? "is-active" : ""}`}
            aria-pressed={on}
            onClick={() => {
              setActive(t.id);
              history.replaceState(null, "", `#${t.id}`);
            }}
          >
            {t.label}
          </button>
        );
      })}
    </nav>
  );

  return (
    <>
      {/* Con tira inferior, el bloque entero se pega; sin ella las pestañas siguen como hasta ahora. */}
      {below ? (
        <div className="section-tabs-stick">
          {nav}
          {below}
        </div>
      ) : (
        nav
      )}
      {tabs.map((t) => (
        <div key={t.id} id={t.id} hidden={selected !== t.id}>
          {t.content}
        </div>
      ))}
    </>
  );
}

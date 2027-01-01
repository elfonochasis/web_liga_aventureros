import type { ReactNode } from "react";

/** Fila de decisión de la organización: texto arriba, acciones apilables en móvil. */
export function DecisionRow({
  children,
  actions,
}: {
  children: ReactNode;
  actions: ReactNode;
}) {
  return (
    <li className="flex flex-col gap-3 border-b border-stone-light pb-3 last:border-0 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">{children}</div>
      <div className="flex flex-wrap gap-2 sm:shrink-0">{actions}</div>
    </li>
  );
}

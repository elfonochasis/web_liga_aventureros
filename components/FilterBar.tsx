import Link from "next/link";
import type { ReactNode } from "react";

/**
 * Formulario GET de filtros. Con `fold`, se pliega tras «Buscar y filtrar» para que en móvil
 * los resultados salgan antes que los campos; se abre solo si hay algún filtro puesto.
 */
export function FilterBar({
  action,
  hidden,
  className = "",
  children,
  fold,
}: {
  action: string;
  hidden?: ReactNode;
  className?: string;
  children: ReactNode;
  fold?: { active: boolean; clearHref: string };
}) {
  const form = (
    <form className={`grid gap-3 ${fold ? "pt-3" : "mb-8"} ${className}`.trim()} action={action} method="get">
      {hidden}
      {children}
      <button type="submit" className="btn self-end">
        Filtrar
      </button>
    </form>
  );
  if (!fold) return form;
  return (
    <details className="fold mb-6" open={fold.active}>
      <summary className="fold__summary font-heading">
        Buscar y filtrar{fold.active ? " · filtros activos" : ""}
      </summary>
      {form}
      {fold.active && (
        <p className="mt-2">
          <Link href={fold.clearHref}>Quitar filtros</Link>
        </p>
      )}
    </details>
  );
}

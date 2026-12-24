import type { ReactNode } from "react";

/** Formulario GET de filtros: misma rejilla y botón Filtrar en los listados. */
export function FilterBar({
  action,
  hidden,
  className = "",
  children,
}: {
  action: string;
  hidden?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <form className={`mb-8 grid gap-3 ${className}`.trim()} action={action} method="get">
      {hidden}
      {children}
      <button type="submit" className="btn self-end">
        Filtrar
      </button>
    </form>
  );
}

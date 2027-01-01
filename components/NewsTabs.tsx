import { QuietTabs } from "@/components/QuietTabs";

/** Pestañas de Novedades: las dos páginas (/cronicas y /gestas) son una sola sección del menú. */
export function NewsTabs({ current }: { current: "cronicas" | "actividad" }) {
  return (
    <QuietTabs
      label="Novedades"
      className="mt-3"
      items={[
        { href: "/cronicas", label: "Crónicas", current: current === "cronicas" },
        { href: "/gestas", label: "Actividad", current: current === "actividad" },
      ]}
    />
  );
}

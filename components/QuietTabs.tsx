import type { ReactNode } from "react";
import Link from "next/link";

export type QuietTabItem = {
  href: string;
  label: ReactNode;
  current?: boolean;
  scroll?: boolean;
};

/** Pestañas de navegación quietas: un solo markup para listados, cuenta y Consejo. */
export function QuietTabs({
  label,
  items,
  className = "",
}: {
  label: string;
  items: QuietTabItem[];
  className?: string;
}) {
  return (
    <nav className={`quiet-tabs ${className}`.trim()} aria-label={label}>
      {items.map((item) => {
        const className = `quiet-tab ${item.current ? "is-active" : ""}`;
        const key = item.href + String(item.label);
        const current = item.current ? "page" : undefined;
        // Ancla de la misma página: <a> nativo para que hashchange llegue a SectionTabs.
        if (item.href.startsWith("#")) {
          return (
            <a key={key} href={item.href} className={className} aria-current={current}>
              {item.label}
            </a>
          );
        }
        return (
          <Link
            key={key}
            href={item.href}
            scroll={item.scroll}
            className={className}
            aria-current={current}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

/**
 * En tienda y paquete de aventura el hub ya no repite el banner ceremonial:
 * esas pantallas traen su propia cabecera de herramienta.
 */
export function LeagueHubFrame({
  banner,
  compact,
  children,
}: {
  banner: ReactNode;
  compact: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const nested = /\/ligas\/[^/]+\/(tienda|aventuras)(\/|$)/.test(pathname);
  return (
    <>
      {nested ? compact : banner}
      {children}
    </>
  );
}

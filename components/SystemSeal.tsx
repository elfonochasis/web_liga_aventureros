import { systemLabel, systemShortLabel, type GameSystemId, resolveGameSystem } from "@/lib/rules";

/** Sello visible del sistema de juego (AME / Crónicas). */
export function SystemSeal({ system, short = false }: { system: string | null | undefined; short?: boolean }) {
  const id = resolveGameSystem(system);
  return (
    <span className="system-seal" data-system={id} title={systemLabel(id)}>
      {short ? systemShortLabel(id) : systemLabel(id)}
    </span>
  );
}

export function systemOptionValue(system: string | null | undefined): GameSystemId {
  return resolveGameSystem(system);
}

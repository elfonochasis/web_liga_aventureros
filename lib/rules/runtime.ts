/**
 * Caché de proceso de los bundles de reglas hidratados desde BD.
 * `getBundle` / combate leen esto tras `getBundleAsync`; el seed queda de respaldo.
 */
import type { GameSystemId, SystemBundle } from "./types";

const hydrated = new Map<GameSystemId, SystemBundle>();

export function setRuntimeBundle(system: GameSystemId, bundle: SystemBundle) {
  hydrated.set(system, bundle);
}

export function getRuntimeBundle(system: GameSystemId): SystemBundle | undefined {
  return hydrated.get(system);
}

export function clearRuntimeBundles(system?: GameSystemId) {
  if (system) hydrated.delete(system);
  else hydrated.clear();
}

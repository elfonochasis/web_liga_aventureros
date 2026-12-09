"use client";

import { useMemo, useState } from "react";
import { LeagueFormFields } from "@/components/LeagueForm";
import type { League } from "@/lib/types";

export type LeaguePresetRow = {
  id: string;
  name: string;
  description: string | null;
  game_system: string;
  payload: Record<string, unknown>;
};

/**
 * Selector de preset + formulario de liga (remonta campos al cambiar plantilla).
 */
export function LeagueCreateWithPresets({ presets }: { presets: LeaguePresetRow[] }) {
  const [presetId, setPresetId] = useState("");

  const league = useMemo((): Partial<League> | undefined => {
    const p = presets.find((x) => x.id === presetId);
    if (!p) return undefined;
    const payload = p.payload ?? {};
    return {
      ...payload,
      game_system: (payload.game_system as string) || p.game_system,
    } as Partial<League>;
  }, [presetId, presets]);

  return (
    <div className="flex flex-col gap-6">
      <label className="field max-w-xl">
        <span>Partir de preset</span>
        <select
          className="input"
          value={presetId}
          onChange={(e) => setPresetId(e.target.value)}
        >
          <option value="">— En blanco —</option>
          {presets.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
              {p.game_system === "cronicas" ? " · Crónicas" : " · Aventuras"}
            </option>
          ))}
        </select>
        {presetId && (
          <small>{presets.find((p) => p.id === presetId)?.description ?? "Plantilla del Consejo."}</small>
        )}
      </label>
      <LeagueFormFields key={presetId || "blank"} league={league} />
    </div>
  );
}

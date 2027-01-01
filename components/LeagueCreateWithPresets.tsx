"use client";

import { useMemo, useState } from "react";
import {
  LeagueFormBasicFields,
  LeagueFormFields,
  LeagueFormHiddenDefaults,
} from "@/components/LeagueForm";
import type { League } from "@/lib/types";
import type { LeagueRuleOptions } from "@/lib/rules/db";

export type LeaguePresetRow = {
  id: string;
  name: string;
  description: string | null;
  game_system: string;
  payload: Record<string, unknown>;
};

type CreateMode = "basic" | "advanced";

/**
 * Selector de preset + formulario básico o avanzado para convocar ligas.
 */
export function LeagueCreateWithPresets({
  presets,
  ruleOptions,
}: {
  presets: LeaguePresetRow[];
  ruleOptions: LeagueRuleOptions;
}) {
  const [presetId, setPresetId] = useState("");
  const [mode, setMode] = useState<CreateMode>("basic");

  const league = useMemo((): Partial<League> | undefined => {
    const p = presets.find((x) => x.id === presetId);
    if (!p) return undefined;
    const payload = p.payload ?? {};
    return {
      ...payload,
      game_system: (payload.game_system as string) || p.game_system,
    } as Partial<League>;
  }, [presetId, presets]);

  const formKey = `${presetId || "blank"}-${mode}`;

  return (
    <div className="flex flex-col gap-6">
      <div className="view-mode-switch" role="group" aria-label="Modo de convocatoria">
        <button
          type="button"
          className={mode === "basic" ? "is-active" : ""}
          aria-pressed={mode === "basic"}
          onClick={() => setMode("basic")}
        >
          Básico
        </button>
        <button
          type="button"
          className={mode === "advanced" ? "is-active" : ""}
          aria-pressed={mode === "advanced"}
          onClick={() => setMode("advanced")}
        >
          Avanzado
        </button>
      </div>
      <input type="hidden" name="create_mode" value={mode} />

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
          <small>{presets.find((p) => p.id === presetId)?.description ?? "Plantilla de la organización."}</small>
        )}
      </label>

      {mode === "basic" ? (
        <div key={formKey}>
          <LeagueFormBasicFields league={league} />
          <LeagueFormHiddenDefaults league={league} />
        </div>
      ) : (
        <LeagueFormFields key={formKey} league={league} ruleOptions={ruleOptions} />
      )}
    </div>
  );
}
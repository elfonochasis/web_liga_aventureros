"use client";

import { useMemo, useState } from "react";
import type { Spell } from "@/lib/rules";
import { SubmitButton } from "@/components/SubmitButton";
import { SpellRuleCard } from "@/components/RuleCard";
import { toggleHeroSpell } from "@/app/jugador/actions";

const PAGE = 40;

/** Búsqueda + paginación del grimoire completo en ficha. */
export function GrimoirePicker({
  heroId,
  spells,
  knownIds,
}: {
  heroId: string;
  spells: Spell[];
  knownIds: string[];
}) {
  const [q, setQ] = useState("");
  const [page, setPage] = useState(0);
  const known = useMemo(() => new Set(knownIds), [knownIds]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = !needle
      ? spells
      : spells.filter(
          (s) =>
            s.name.toLowerCase().includes(needle) ||
            String(s.level).includes(needle) ||
            s.lists.some((l) => l.toLowerCase().includes(needle)) ||
            (s.description?.toLowerCase().includes(needle) ?? false),
        );
    return [...list].sort((a, b) => a.level - b.level || a.name.localeCompare(b.name, "es"));
  }, [spells, q]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const slice = filtered.slice(page * PAGE, page * PAGE + PAGE);

  return (
    <details>
      <summary className="cursor-pointer text-gold">Añadir del grimoire completo ({spells.length})</summary>
      <div className="mt-3 flex flex-col gap-3">
        <label className="field">
          <span>Buscar</span>
          <input
            className="input"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(0);
            }}
            placeholder="nombre, lista, nivel…"
          />
        </label>
        <div className="max-h-80 overflow-auto flex flex-col">
          {slice.map((sp) => (
            <SpellRuleCard
              key={sp.id}
              spell={sp}
              actions={
                known.has(sp.id) ? (
                  <span className="text-sm text-muted-strong">Conocido ✓</span>
                ) : (
                  <form action={toggleHeroSpell}>
                    <input type="hidden" name="hero_id" value={heroId} />
                    <input type="hidden" name="catalog_id" value={sp.id} />
                    <input type="hidden" name="known" value="1" />
                    <input type="hidden" name="prepared" value="1" />
                    <SubmitButton variant="btn-ghost" className="btn-sm">
                      Aprender
                    </SubmitButton>
                  </form>
                )
              }
            />
          ))}
          {slice.length === 0 && <p className="text-sm text-muted">Sin coincidencias.</p>}
        </div>
        {pages > 1 && (
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className="btn btn-ghost btn-sm" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
              Anterior
            </button>
            <span className="text-sm text-muted">
              {page + 1} / {pages} · {filtered.length} resultados
            </span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              disabled={page >= pages - 1}
              onClick={() => setPage((p) => p + 1)}
            >
              Siguiente
            </button>
          </div>
        )}
      </div>
    </details>
  );
}
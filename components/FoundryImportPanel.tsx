"use client";

/**
 * Preview + confirmación de importación Foundry (Consejo).
 */
import { useState, useTransition } from "react";
import { applyFoundryAction, previewFoundryAction } from "@/app/admin/reglas/foundry/actions";
import type { FoundryImportReport, FoundryPreview } from "@/lib/rules/foundry/import";
import { SubmitButton } from "@/components/SubmitButton";

function Totals({ data }: { data: FoundryPreview | FoundryImportReport }) {
  return (
    <ul className="mb-3 text-sm text-bone">
      <li>Objetos: {data.totals.rule_items ?? 0}</li>
      <li>Conjuros: {data.totals.rule_spells ?? 0}</li>
      <li>Clases: {data.totals.rule_classes ?? 0}</li>
      <li>Especies: {data.totals.rule_species ?? 0}</li>
      <li>Rasgos: {data.totals.rule_features ?? 0}</li>
      <li>
        Emparejados: {data.matched} · Altas: {data.created}
      </li>
    </ul>
  );
}

export function FoundryImportPanel() {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<FoundryPreview | null>(null);
  const [report, setReport] = useState<FoundryImportReport | null>(null);

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted">
        Baja el zip de <code>main</code> de foundryvtt_marcadeleste y lee solo packs jugables de Aventuras y
        Crónicas (incluye suplementos). Estelar, bestiario, macros, tablas, diarios y escenas quedan fuera.
      </p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="btn"
          disabled={pending}
          onClick={() =>
            start(async () => {
              setError(null);
              setReport(null);
              const res = await previewFoundryAction();
              if (!res.ok) setError(res.error);
              else setPreview(res.preview);
            })
          }
        >
          {pending && !preview ? "Leyendo compendios…" : "Previsualizar"}
        </button>
      </div>
      {error && <p className="text-sm text-blood">{error}</p>}
      {preview && !report && (
        <div>
          <Totals data={preview} />
          <p className="mb-2 text-sm text-muted">Packs: {preview.packs.map((p) => `${p.folder} (${p.count})`).join(" · ")}</p>
          {preview.unmatchedCatalog.length > 0 && (
            <details className="mb-3">
              <summary className="cursor-pointer text-sm text-gold">
                Filas actuales sin pareja ({preview.unmatchedCatalog.length}) — se conservan
              </summary>
              <ul className="mt-2 max-h-40 overflow-auto text-sm text-muted">
                {preview.unmatchedCatalog.slice(0, 80).map((r) => (
                  <li key={`${r.table}-${r.id}`}>
                    {r.system} · {r.name} <code>{r.id}</code>
                  </li>
                ))}
              </ul>
            </details>
          )}
          {preview.unmatchedHeroRefs.length > 0 && (
            <details className="mb-3">
              <summary className="cursor-pointer text-sm text-gold">
                Inventario o conjuros de héroes sin pareja ({preview.unmatchedHeroRefs.length})
              </summary>
              <ul className="mt-2 max-h-40 overflow-auto text-sm text-muted">
                {preview.unmatchedHeroRefs.map((r, i) => (
                  <li key={`${r.catalog_id}-${i}`}>
                    {r.hero}: {r.name} <code>{r.catalog_id}</code>
                  </li>
                ))}
              </ul>
            </details>
          )}
          <form
            action={() =>
              start(async () => {
                if (!window.confirm("Esto reescribe el catálogo con los _id de Foundry y remapea héroes. ¿Continuar?")) {
                  return;
                }
                setError(null);
                const res = await applyFoundryAction();
                if (!res.ok) setError(res.error);
                else setReport(res.report);
              })
            }
          >
            <SubmitButton pendingText="Importando…">Importar y remapear</SubmitButton>
          </form>
        </div>
      )}
      {report && (
        <div>
          <p className="mb-2 font-semibold text-gold">Importación terminada.</p>
          <Totals data={report} />
          <ul className="text-sm text-bone">
            <li>Filas upsert: {report.upserted}</li>
            <li>Inventario remapeado: {report.remappedInventory}</li>
            <li>Conjuros remapeados: {report.remappedSpells}</li>
            <li>Tienda remapeada: {report.remappedShop}</li>
            <li>Packs / ligas: {report.remappedPacks}</li>
            <li>IDs viejos borrados: {report.deletedLegacy}</li>
            <li>Iconos subidos: {report.iconsUploaded}</li>
            <li>Filas admin conservadas: {report.keptAdmin}</li>
          </ul>
        </div>
      )}
    </div>
  );
}

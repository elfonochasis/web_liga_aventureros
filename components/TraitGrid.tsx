/**
 * Rasgos en rejilla compacta: icono, nombre y nivel; el detalle se despliega con un toque
 * y la tarjeta abierta ocupa toda la fila para leerse cómoda.
 */
import { RuleGlyph } from "@/components/RuleCard";

export type TraitItem = {
  id: string;
  title: string;
  description?: string;
  level?: number;
  gameIcon?: string;
  imageUrl?: string;
};

const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

function TraitHead({ t }: { t: TraitItem }) {
  return (
    <>
      <RuleGlyph imageUrl={t.imageUrl} gameIcon={t.gameIcon ?? "sparkles"} name={t.title} size={32} />
      <span className="trait__name">{t.title}</span>
      {t.level != null && t.level > 1 ? <span className="badge badge-gold trait__lvl tabular-nums">Nv {t.level}</span> : null}
    </>
  );
}

export function TraitGrid({
  groups,
  empty = "Sin rasgos para esta clase.",
}: {
  groups: { label: string; items: TraitItem[] }[];
  empty?: string;
}) {
  const shown = groups.filter((g) => g.items.length > 0);
  if (!shown.length) return <p className="text-sm text-muted-strong">{empty}</p>;
  return (
    <div className="flex flex-col gap-4">
      {shown.map((g) => (
        <section key={g.label}>
          {shown.length > 1 || g.label ? (
            <h3 className="label mb-2">
              {g.label} <span className="text-muted tabular-nums">· {g.items.length}</span>
            </h3>
          ) : null}
          <ul className="trait-grid">
            {g.items.map((t) => {
              const body = t.description?.trim() ?? "";
              // Sin texto más allá del nombre no hay nada que desplegar.
              const hasBody = !!body && fold(body) !== fold(t.title);
              return (
                <li key={t.id}>
                  {hasBody ? (
                    <details className="trait">
                      <summary className="trait__head">
                        <TraitHead t={t} />
                      </summary>
                      <p className="trait__body">{body}</p>
                    </details>
                  ) : (
                    <div className="trait trait__head">
                      <TraitHead t={t} />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

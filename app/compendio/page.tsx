import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { socialMetadata } from "@/lib/og-meta";
import { SECTIONS } from "@/lib/sections";
import { Empty, PageHeading, PageShell, Panel } from "@/components/ui";
import { QuietTabs } from "@/components/QuietTabs";
import { FilterBar } from "@/components/FilterBar";
import { getBundleAsync } from "@/lib/rules/db";
import type { CatalogItem, GameSystemId, Spell } from "@/lib/rules/types";

export const metadata: Metadata = socialMetadata({
  title: "Compendio",
  description: "Equipo, conjuros, clases y especies de Aventuras en la Marca del Este y Crónicas de la Marca, para consultar al forjar o jugar.",
  path: "/compendio",
});

const SYSTEMS: { id: GameSystemId; label: string }[] = [
  { id: "aventuras", label: "Aventuras (clásico)" },
  { id: "cronicas", label: "Crónicas de la Marca" },
];
const TABS = [
  { id: "equipo", label: "Equipo" },
  { id: "conjuros", label: "Conjuros" },
  { id: "clases", label: "Clases" },
  { id: "especies", label: "Especies" },
] as const;
type Tab = (typeof TABS)[number]["id"];

const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const matches = (q: string, ...texts: (string | undefined)[]) => !q || texts.some((t) => t && fold(t).includes(q));

export default async function CompendioPage({
  searchParams,
}: {
  searchParams: Promise<{ sistema?: string; tab?: string; q?: string; lista?: string; nivel?: string }>;
}) {
  const sp = await searchParams;
  const system: GameSystemId = sp.sistema === "cronicas" ? "cronicas" : "aventuras";
  const tab: Tab = (TABS.find((t) => t.id === sp.tab)?.id ?? "equipo") as Tab;
  const q = fold((sp.q ?? "").trim().slice(0, 60));
  const bundle = await getBundleAsync(system);

  return (
    <PageShell width="list">
      <PageHeading
        map={{ theme: "criptas", seed: "compendio" }}
        kicker={SECTIONS.compendio.description}
        icon="book-cover"
        title="Compendio"
        subtitle="Consulta el equipo, los conjuros, las clases y las especies que puedes usar al forjar tu héroe. Cada liga puede limitar qué se permite."
      >
        <QuietTabs
          label="Reglamento"
          items={SYSTEMS.map((s) => ({ href: `/compendio?sistema=${s.id}&tab=${tab}`, label: s.label, current: s.id === system }))}
        />
      </PageHeading>

      <QuietTabs
        label="Apartado del compendio"
        className="section-tabs mb-6"
        items={TABS.map((t) => ({ href: `/compendio?sistema=${system}&tab=${t.id}`, label: t.label, current: t.id === tab }))}
      />

      {tab === "equipo" && <EquipmentTab bundle={bundle} q={q} raw={sp.q ?? ""} system={system} />}
      {tab === "conjuros" && <SpellsTab spells={bundle.catalogs.spells} q={q} raw={sp.q ?? ""} system={system} lista={sp.lista} nivel={sp.nivel} />}
      {tab === "clases" && (
        <div className="grid gap-4 md:grid-cols-2">
          {bundle.classes.map((c) => (
            <Panel key={c.id} title={c.name}>
              <dl className="grid gap-1 text-sm">
                <div className="stat-line"><dt>Dado de golpe</dt><dd>d{c.hitDie}</dd></div>
                {c.primaries?.length ? <div className="stat-line"><dt>Atributo principal</dt><dd>{c.primaries.join(", ").toUpperCase()}</dd></div> : null}
                {c.maxLevel ? <div className="stat-line"><dt>Nivel máximo</dt><dd>{c.maxLevel}</dd></div> : null}
                {c.alignments?.length ? <div className="stat-line"><dt>Alineamiento</dt><dd>{c.alignments.join(", ")}</dd></div> : null}
              </dl>
              {c.weapons?.length ? <p className="mt-3 text-sm"><strong>Armas:</strong> {c.weapons.join(", ")}</p> : null}
              {c.armor?.length ? <p className="mt-1 text-sm"><strong>Armaduras:</strong> {c.armor.join(", ")}</p> : null}
              <p className="mt-3">
                <Link href={`/compendio?sistema=${system}&tab=conjuros&lista=${c.id}`} className="text-sm">Conjuros de {c.name.toLowerCase()} →</Link>
              </p>
            </Panel>
          ))}
        </div>
      )}
      {tab === "especies" && (
        <div className="grid gap-4 md:grid-cols-2">
          {bundle.species.map((s) => (
            <Panel key={s.id} title={s.name}>
              <dl className="grid gap-1 text-sm">
                {s.modifiers && Object.keys(s.modifiers).length > 0 && (
                  <div className="stat-line">
                    <dt>Modificadores</dt>
                    <dd>{Object.entries(s.modifiers).map(([k, v]) => `${k.toUpperCase()} ${Number(v) > 0 ? "+" : ""}${v}`).join(" · ")}</dd>
                  </div>
                )}
                {s.movement ? <div className="stat-line"><dt>Movimiento</dt><dd>{s.movement} m</dd></div> : null}
                {s.size ? <div className="stat-line"><dt>Tamaño</dt><dd>{s.size}</dd></div> : null}
                {s.languages?.length ? <div className="stat-line"><dt>Idiomas</dt><dd>{s.languages.join(", ")}</dd></div> : null}
              </dl>
              {s.notes && <p className="mt-3 text-sm">{s.notes}</p>}
              {s.skillNotes?.length ? (
                <ul className="mt-2 list-disc pl-5 text-sm">
                  {s.skillNotes.map((n) => <li key={n}>{n}</li>)}
                </ul>
              ) : null}
            </Panel>
          ))}
        </div>
      )}
    </PageShell>
  );
}

function SearchBox({ system, tab, raw, extra }: { system: string; tab: string; raw: string; extra?: ReactNode }) {
  return (
    <FilterBar
      action="/compendio"
      className={extra ? "sm:grid-cols-[1fr_12rem_8rem_auto]" : "sm:grid-cols-[1fr_auto]"}
      hidden={
        <>
          <input type="hidden" name="sistema" value={system} />
          <input type="hidden" name="tab" value={tab} />
        </>
      }
    >
      <label className="field">
        <span>Buscar</span>
        <input className="input" name="q" defaultValue={raw} placeholder={tab === "conjuros" ? "Nombre o efecto" : "Espada, cuerda, cota…"} />
      </label>
      {extra}
    </FilterBar>
  );
}

function itemStats(it: CatalogItem): string {
  const bits = [
    it.damage && `Daño ${it.damage}${it.damageTwoHands ? ` (${it.damageTwoHands} a dos manos)` : ""}`,
    it.acAme != null && `CA ${it.acAme}${it.acAmeAlt != null ? ` [${it.acAmeAlt}]` : ""}`,
    it.acBonus != null && `CA +${it.acBonus}`,
    it.rangeM && `Alcance ${it.rangeM} m`,
    it.weightKg != null && `${it.weightKg} kg`,
  ].filter(Boolean);
  return bits.join(" · ");
}

function EquipmentTab({
  bundle,
  q,
  raw,
  system,
}: {
  bundle: Awaited<ReturnType<typeof getBundleAsync>>;
  q: string;
  raw: string;
  system: string;
}) {
  const groups: { title: string; items: CatalogItem[] }[] = [
    { title: "Armas", items: bundle.catalogs.weapons },
    { title: "Armaduras y escudos", items: bundle.catalogs.armor },
    { title: "Equipo de aventurero", items: bundle.catalogs.gear },
    { title: "Objetos mágicos", items: bundle.catalogs.magicItems },
  ].map((g) => ({ ...g, items: g.items.filter((it) => matches(q, it.name, it.category, it.notes)) }));
  const total = groups.reduce((n, g) => n + g.items.length, 0);
  return (
    <>
      <SearchBox system={system} tab="equipo" raw={raw} />
      {total === 0 && <Empty>Nada coincide con «{raw}».</Empty>}
      {groups.map(
        (g) =>
          g.items.length > 0 && (
            <Panel key={g.title} title={`${g.title} (${g.items.length})`} className="mb-6">
              <ul className="rows">
                {g.items.map((it) => {
                  const stats = itemStats(it);
                  return (
                    <li key={it.id} className="min-w-0">
                      <p className="flex flex-wrap items-baseline justify-between gap-x-3">
                        <strong className="font-heading text-lg">{it.name}</strong>
                        <span className="tabular-nums text-muted">{it.cost ?? (it.costGold != null ? `${it.costGold} mo` : it.valueGold != null ? `${it.valueGold} mo` : "—")}</span>
                      </p>
                      {(stats || it.category) && <p className="text-sm text-muted">{[it.category, stats].filter(Boolean).join(" · ")}</p>}
                      {it.notes && <p className="mt-1 text-sm">{it.notes}</p>}
                    </li>
                  );
                })}
              </ul>
            </Panel>
          ),
      )}
    </>
  );
}

const LIST_LABEL: Record<string, string> = { mago: "Mago", clerigo: "Clérigo", druida: "Druida", ilusionista: "Ilusionista", bardo: "Bardo", paladin: "Paladín", explorador: "Explorador", nigromante: "Nigromante" };
const listLabel = (id: string) => LIST_LABEL[id] ?? id.charAt(0).toUpperCase() + id.slice(1);

function SpellsTab({
  spells,
  q,
  raw,
  system,
  lista,
  nivel,
}: {
  spells: Spell[];
  q: string;
  raw: string;
  system: string;
  lista?: string;
  nivel?: string;
}) {
  const lists = [...new Set(spells.flatMap((s) => s.lists))].sort();
  const list = lista && lists.includes(lista) ? lista : "";
  const level = nivel && /^\d$/.test(nivel) ? Number(nivel) : null;
  const levelIn = (s: Spell) => (list ? (s.levels?.[list] ?? s.level) : s.level);
  const shown = spells
    .filter((s) => (!list || s.lists.includes(list)) && (level == null || levelIn(s) === level) && matches(q, s.name, s.description))
    .sort((a, b) => levelIn(a) - levelIn(b) || a.name.localeCompare(b.name, "es"));
  // Sin filtro no se vuelcan 400 conjuros: se pide elegir lista o buscar.
  const needsFilter = !list && level == null && !q;
  const byLevel = new Map<number, Spell[]>();
  for (const s of shown) byLevel.set(levelIn(s), [...(byLevel.get(levelIn(s)) ?? []), s]);
  return (
    <>
      <SearchBox
        system={system}
        tab="conjuros"
        raw={raw}
        extra={
          <>
            <label className="field">
              <span>Lista</span>
              <select className="input" name="lista" defaultValue={list}>
                <option value="">Todas</option>
                {lists.map((l) => <option key={l} value={l}>{listLabel(l)}</option>)}
              </select>
            </label>
            <label className="field">
              <span>Nivel</span>
              <select className="input" name="nivel" defaultValue={level ?? ""}>
                <option value="">Todos</option>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
          </>
        }
      />
      {needsFilter ? (
        <Panel>
          <p className="mb-3">Elige una lista para ver sus conjuros, o busca por nombre:</p>
          <p className="flex flex-wrap gap-2">
            {lists.map((l) => (
              <Link key={l} href={`/compendio?sistema=${system}&tab=conjuros&lista=${l}`} className="btn btn-sm">{listLabel(l)}</Link>
            ))}
          </p>
        </Panel>
      ) : shown.length === 0 ? (
        <Empty>Ningún conjuro coincide con esos filtros.</Empty>
      ) : (
        [...byLevel.entries()].map(([lv, list]) => (
          <Panel key={lv} title={`Nivel ${lv} (${list.length})`} className="mb-6">
            <ul className="flex flex-col gap-2">
              {list.map((s) => (
                <li key={s.id}>
                  <details className="fold">
                    <summary className="fold__summary">
                      <span className="font-heading text-lg">{s.name}</span>{" "}
                      <span className="text-sm text-muted">{s.lists.map(listLabel).join(", ")}</span>
                    </summary>
                    <dl className="mt-2 grid gap-1 text-sm sm:grid-cols-2">
                      {s.range && <div className="stat-line"><dt>Alcance</dt><dd>{s.range}</dd></div>}
                      {s.duration && <div className="stat-line"><dt>Duración</dt><dd>{s.duration}</dd></div>}
                      {s.castingTime && <div className="stat-line"><dt>Lanzamiento</dt><dd>{s.castingTime}</dd></div>}
                      {s.save && <div className="stat-line"><dt>Salvación</dt><dd>{s.save}</dd></div>}
                    </dl>
                    <p className="mt-2 whitespace-pre-line">{s.description}</p>
                  </details>
                </li>
              ))}
            </ul>
          </Panel>
        ))
      )}
    </>
  );
}

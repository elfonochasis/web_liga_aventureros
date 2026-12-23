import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Empty, Panel } from "@/components/ui";
import { ShareButtons } from "@/components/ShareButtons";
import { fmtDate, safePath } from "@/lib/format";
import { absoluteUrl } from "@/lib/site";
import { shareGestasWall } from "@/lib/share-copy";
import { socialMetadata } from "@/lib/og-meta";

export const metadata: Metadata = socialMetadata({
  title: "Muro de gestas",
  description: "Últimas hazañas de la Liga de Aventureros en La Marca del Este.",
  path: "/gestas",
});

const KIND_LABELS: Record<string, string> = {
  report_validated: "Gesta",
  hero_created: "Héroe",
  hero_fallen: "Caído",
  league_opened: "Liga",
  chronicle_published: "Crónica",
};

/** Muro cronológico de actividad social. */
export default async function GestasWallPage({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string }>;
}) {
  const sp = await searchParams;
  const kind = sp.kind?.trim() || "";
  const supabase = await createClient();

  let q = supabase
    .from("activity_events")
    .select("id, kind, title, summary, url_path, created_at")
    .order("created_at", { ascending: false })
    .limit(40);
  if (kind) q = q.eq("kind", kind);

  const { data } = await q;
  const events = data ?? [];

  const wallShare = shareGestasWall();

  const filters = [
    { href: "/gestas", label: "Todo" },
    { href: "/gestas?kind=report_validated", label: "Gestas" },
    { href: "/gestas?kind=hero_created", label: "Héroes" },
    { href: "/gestas?kind=hero_fallen", label: "Caídos" },
    { href: "/gestas?kind=league_opened", label: "Ligas" },
    { href: "/gestas?kind=chronicle_published", label: "Crónicas" },
  ];

  return (
    <div className="mx-auto max-w-3xl px-4 pt-8">
      <header className="mb-8 text-center">
        <h1 className="title-epic text-5xl sm:text-6xl">Muro de gestas</h1>
        <p className="mt-2 text-muted">Las hazañas que resonaron en la taberna.</p>
        <div className="mt-4 flex justify-center">
          <ShareButtons
            url={absoluteUrl("/gestas")}
            title={wallShare.title}
            text={wallShare.text}
            textX={wallShare.textX}
          />
        </div>
      </header>

      <nav className="mb-6 flex flex-wrap justify-center gap-2" aria-label="Filtros">
        {filters.map((f) => {
          const filterKind = f.href === "/gestas" ? "" : new URL(f.href, "http://local").searchParams.get("kind") ?? "";
          const active = kind === filterKind;
          return (
            <Link key={f.href} href={f.href} className={`btn btn-sm ${active ? "btn-blood" : "btn-ghost"}`}>
              {f.label}
            </Link>
          );
        })}
      </nav>

      <Panel>
        {events.length === 0 && <Empty>Aún no hay actividad en el muro.</Empty>}
        <ul className="flex flex-col gap-5">
          {events.map((ev) => (
            <li key={ev.id} className="border-b border-stone-light pb-4 last:border-0">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="label">{KIND_LABELS[ev.kind] ?? ev.kind}</span>
                <span className="text-xs text-muted">{fmtDate(ev.created_at)}</span>
              </div>
              <h2 className="mt-1 font-heading text-xl text-gold-bright">
                <Link href={safePath(ev.url_path, "/gestas")}>{ev.title}</Link>
              </h2>
              {ev.summary && <p className="mt-1 line-clamp-3 text-sm text-muted">{ev.summary}</p>}
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}

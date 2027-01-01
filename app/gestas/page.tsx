import { groupFeed } from "@/lib/group-feed";
import { SECTIONS } from "@/lib/sections";
import { NewsTabs } from "@/components/NewsTabs";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { Empty, PageHeading, PageShell, Panel } from "@/components/ui";
import { ShareButtons } from "@/components/ShareButtons";
import { QuietTabs } from "@/components/QuietTabs";
import { ActivityFeedList } from "@/components/ActivityFeedList";
import { absoluteUrl } from "@/lib/site";
import { shareGestasWall } from "@/lib/share-copy";
import { socialMetadata } from "@/lib/og-meta";

export const metadata: Metadata = socialMetadata({
  title: "Actividad · Novedades",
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

const FILTERS = [
  { href: "/gestas", label: "Todo", kind: "" },
  { href: "/gestas?kind=report_validated", label: "Informes", kind: "report_validated" },
  { href: "/gestas?kind=hero_created", label: "Héroes", kind: "hero_created" },
  { href: "/gestas?kind=hero_fallen", label: "Caídos", kind: "hero_fallen" },
  { href: "/gestas?kind=league_opened", label: "Ligas", kind: "league_opened" },
  { href: "/gestas?kind=chronicle_published", label: "Crónicas", kind: "chronicle_published" },
];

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
  const events = kind === "hero_created" ? (data ?? []) : groupFeed(data ?? []);

  const wallShare = shareGestasWall();

  return (
    <PageShell width="list">
      <PageHeading map={{ theme: "cronicas", seed: "novedades" }} kicker={SECTIONS.novedades.description} title="Novedades" subtitle="Actividad: lo último que ha pasado en la Liga, de informes validados a héroes caídos.">
        <NewsTabs current="actividad" />
        <div className="mt-3 flex justify-center">
          <ShareButtons
            url={absoluteUrl("/gestas")}
            title={wallShare.title}
            text={wallShare.text}
            textX={wallShare.textX}
          />
        </div>
      </PageHeading>

      <QuietTabs
        className="section-tabs mb-4"
        label="Filtros"
        items={FILTERS.map((f) => ({ href: f.href, label: f.label, current: kind === f.kind }))}
      />

      <Panel>
        <h2 className="sr-only">Actividad reciente</h2>
        {events.length === 0 && <Empty>Aún no hay actividad en el muro.</Empty>}
        <ActivityFeedList items={events} kindLabels={KIND_LABELS} summaryClamp={3} />
      </Panel>
    </PageShell>
  );
}

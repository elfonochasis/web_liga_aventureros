import { SECTIONS } from "@/lib/sections";
import { NewsTabs } from "@/components/NewsTabs";
import type { Metadata } from "next";
import { socialMetadata } from "@/lib/og-meta";
import Link from "next/link";
import { cachedPublic, publicClient } from "@/lib/public-cache";
import type { Chronicle } from "@/lib/types";
import { Empty, PageHeading, PageShell } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { AdminActions } from "@/components/AdminActions";
import { fmtDate } from "@/lib/format";
import { SystemSeal } from "@/components/SystemSeal";

export const metadata: Metadata = socialMetadata({
  title: "Novedades",
  description:
    "Diario de crónicas de la Liga de Aventureros: lo que ocurrió en cada liga de La Marca del Este.",
  path: "/cronicas",
});

const getChronicles = cachedPublic("chronicles-list", async () => {
  const { data } = await publicClient()
    .from("chronicles")
    .select("*, leagues(name, slug, game_system)")
    .eq("published", true)
    .order("published_at", { ascending: false });
  return data ?? [];
});

export default async function ChroniclesPage() {
  const chronicles = (await getChronicles()) as (Chronicle & {
    leagues: { name: string; slug: string; game_system: string | null } | null;
  })[];

  return (
    <PageShell width="read">
      <PageHeading
        map={{ theme: "cronicas", seed: "novedades" }}
        kicker={SECTIONS.novedades.description}
        title="Novedades"
        subtitle="Crónicas de la Liga: noticias, relatos de cada temporada y anuncios de la organización."
      >
        <NewsTabs current="cronicas" />
      </PageHeading>

      <AdminActions
        className="mb-8 justify-center motion-rise motion-rise-delay-2"
        actions={[
          { href: "/admin/cronicas#nueva", label: "Nueva crónica", variant: "btn-blood" },
          { href: "/admin/cronicas", label: "Gestionar crónicas" },
        ]}
      />

      {chronicles.length === 0 && <Empty>Los cronistas aún no han publicado nada.</Empty>}

      {chronicles.length > 0 && <h2 className="sr-only">Crónicas publicadas</h2>}
      <div className="flex flex-col gap-5">
        {chronicles.map((c, i) => (
          <Link
            key={c.id}
            href={`/cronicas/${c.slug}`}
            className="block hover:no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#a8843f]"
          >
            <article
              className={`parchment transition-[filter] duration-150 hover:brightness-[1.04] ${i < 3 ? "motion-rise" : ""} ${i === 1 ? "motion-rise-delay-1" : i === 2 ? "motion-rise-delay-2" : ""}`}
            >
              <div className="flex flex-col gap-5 md:flex-row md:items-start">
                {c.cover_url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={c.cover_url}
                    alt=""
                    className="h-44 w-full shrink-0 border-2 border-stone-light object-cover md:h-40 md:w-52"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <p className="label !text-gold">
                    {fmtDate(c.published_at)}
                    {c.leagues && (
                      <>
                        {" "}
                        · {c.leagues.name}
                      </>
                    )}
                  </p>
                  {c.leagues?.game_system && (
                    <div className="mt-2">
                      <SystemSeal system={c.leagues.game_system} size="sm" short />
                    </div>
                  )}
                  <h3 className="!mt-2 !text-2xl md:!text-3xl">{c.title}</h3>
                  {c.excerpt && <p className="mt-3 text-ink">{c.excerpt}</p>}
                  <p className="gothic mt-5 text-lg text-blood">
                    <Icon name="quill-ink" className="mr-2 inline-block" />
                    Leer la crónica
                  </p>
                </div>
              </div>
            </article>
          </Link>
        ))}
      </div>
    </PageShell>
  );
}
import type { Metadata } from "next";
import { socialMetadata } from "@/lib/og-meta";
import { Icon } from "@/components/Icon";
import Link from "next/link";
import { cachedPublic, publicClient } from "@/lib/public-cache";
import type { Chronicle } from "@/lib/types";
import { Empty } from "@/components/ui";
import { AdminActions } from "@/components/AdminActions";
import { fmtDate } from "@/lib/format";
import { SystemSeal } from "@/components/SystemSeal";

export const metadata: Metadata = socialMetadata({
  title: "Crónicas",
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
    <div className="mx-auto max-w-4xl px-4 pb-12">
      <header className="flex min-h-[min(38vh,calc(100vh-var(--hud-h)-12rem))] flex-col items-center justify-center py-10 text-center">
        <Icon name="scroll-unfurled" size={48} className="text-gold motion-rise" aria-hidden />
        <h1 className="title-epic mt-4 text-5xl md:text-7xl motion-rise motion-rise-delay-1">Crónicas de la Liga</h1>
        <p className="subtitle-flavor mx-auto mt-4 max-w-xl text-lg motion-rise motion-rise-delay-2">
          Relatos del reino, fechados y firmados por quien los vivió.
        </p>
      </header>

      <AdminActions
        className="mb-8 justify-center motion-rise motion-rise-delay-2"
        actions={[
          { href: "/admin/cronicas#nueva", label: "Nueva crónica", variant: "btn-blood" },
          { href: "/admin/cronicas", label: "Scriptorium" },
        ]}
      />

      {chronicles.length === 0 && <Empty>Los cronistas aún no han publicado nada.</Empty>}

      <div className="flex flex-col gap-8">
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
                    className="h-44 w-full shrink-0 border-2 border-black object-cover md:h-40 md:w-52"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <p className="label !text-[#6b5328]">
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
                  <h2 className="!mt-2 !text-2xl md:!text-3xl">{c.title}</h2>
                  {c.excerpt && <p className="mt-3 text-[#2b1d0e]/90">{c.excerpt}</p>}
                  <p className="gothic mt-5 text-lg text-[#6e140c]">
                    <Icon name="quill-ink" className="mr-2 inline-block" />
                    Leer la crónica
                  </p>
                </div>
              </div>
            </article>
          </Link>
        ))}
      </div>
    </div>
  );
}
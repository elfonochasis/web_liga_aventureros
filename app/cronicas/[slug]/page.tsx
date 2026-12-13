import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { JsonLd } from "@/components/JsonLd";
import { createClient } from "@/lib/supabase/server";
import { cachedPublic, publicClient } from "@/lib/public-cache";
import type { Chronicle } from "@/lib/types";
import { RichText } from "@/components/RichText";
import { fmtDate } from "@/lib/format";
import { ShareMenu } from "@/components/ShareMenu";
import { SocialBlock } from "@/components/SocialBlock";
import { AdminActions } from "@/components/AdminActions";
import { absoluteUrl } from "@/lib/site";
import { shareCronica } from "@/lib/share-copy";
import { socialMetadata } from "@/lib/og-meta";
import { Icon } from "@/components/Icon";
import { SystemSeal } from "@/components/SystemSeal";

type ChronicleFull = Chronicle & {
  leagues: { name: string; slug: string; game_system: string | null } | null;
  profiles: { display_name: string } | null;
};
const CHRONICLE_SELECT = "*, leagues(name, slug, game_system), profiles(display_name)";

const getPublicChronicle = cachedPublic("chronicle-by-slug", async (slug: string) => {
  const { data } = await publicClient().from("chronicles").select(CHRONICLE_SELECT).eq("slug", slug).maybeSingle();
  return (data as ChronicleFull | null) ?? null;
});

/** Pública desde caché; si no lo es (borrador), con la sesión para que el Consejo pueda previsualizarla. */
const getChronicle = cache(async (slug: string): Promise<ChronicleFull | null> => {
  const pub = await getPublicChronicle(slug);
  if (pub) return pub;
  const supabase = await createClient();
  const { data } = await supabase.from("chronicles").select(CHRONICLE_SELECT).eq("slug", slug).maybeSingle();
  return (data as ChronicleFull | null) ?? null;
});

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const data = await getChronicle(slug);
  if (!data) return { title: "Crónica" };
  return socialMetadata({
    title: data.title,
    description: data.excerpt || "Crónica de La Marca del Este",
    path: `/cronicas/${slug}`,
  });
}

/** Una crónica se lee como una entrada del diario de Baldur's Gate. */
export default async function ChroniclePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = await getChronicle(slug);
  if (!c) notFound();
  const cronicaShare = shareCronica({ title: c.title, excerpt: c.excerpt });

  return (
    <div className="mx-auto max-w-3xl px-4 pb-12">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: c.title,
          ...(c.excerpt ? { description: c.excerpt } : {}),
          ...(c.published_at ? { datePublished: c.published_at } : {}),
          ...(c.cover_url ? { image: c.cover_url } : {}),
          author: { "@type": "Person", name: c.profiles?.display_name ?? "La Liga de Aventureros" },
          publisher: { "@type": "Organization", name: "La Liga de Aventureros" },
          mainEntityOfPage: absoluteUrl(`/cronicas/${c.slug}`),
          inLanguage: "es-ES",
        }}
      />
      <header className="flex min-h-[min(36vh,calc(100vh-var(--hud-h)-18rem))] flex-col items-center justify-center py-10 text-center">
        <Link href="/cronicas" className="btn btn-ghost btn-sm motion-rise">
          <Icon name="scroll-unfurled" /> Diario de crónicas
        </Link>
        <p className="label mt-6 tracking-[0.12em] text-muted motion-rise motion-rise-delay-1">
          {fmtDate(c.published_at)}
          {c.leagues && (
            <>
              {" "}
              ·{" "}
              <Link href={`/ligas/${c.leagues.slug}`} className="text-gold hover:text-gold-bright">
                {c.leagues.name}
              </Link>
            </>
          )}
        </p>
        <h1 className="title-epic mt-3 text-4xl md:text-5xl motion-rise motion-rise-delay-1">{c.title}</h1>
        {c.leagues?.game_system && (
          <div className="mt-4 flex justify-center motion-rise motion-rise-delay-2">
            <SystemSeal system={c.leagues.game_system} size="md" short />
          </div>
        )}
        {c.profiles && (
          <p className="mt-3 text-sm text-muted motion-rise motion-rise-delay-2">Por {c.profiles.display_name}</p>
        )}
        <div className="mt-6 flex flex-col items-center gap-3 motion-rise motion-rise-delay-2">
          <ShareMenu
            url={absoluteUrl(`/cronicas/${slug}`)}
            title={cronicaShare.title}
            text={cronicaShare.text}
            textX={cronicaShare.textX}
            cardType="cronica"
            cardId={c.id}
          />
          <AdminActions actions={[{ href: `/admin/cronicas/${c.id}`, label: "Editar crónica", variant: "btn-blood" }]} />
        </div>
      </header>

      <article className="parchment">
        {c.cover_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={c.cover_url} alt="" className="mb-5 w-full border-2 border-black" />
        )}
        <RichText text={c.body} dropCap />
      </article>

      <div className="mt-8">
        <SocialBlock targetType="cronica" targetId={c.id} path={`/cronicas/${slug}`} />
      </div>
    </div>
  );
}
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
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

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const supabase = await createClient();
  const { data } = await supabase.from("chronicles").select("title, excerpt").eq("slug", slug).maybeSingle();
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
  const supabase = await createClient();
  const { data } = await supabase
    .from("chronicles")
    .select("*, leagues(name, slug, game_system), profiles(display_name)")
    .eq("slug", slug)
    .maybeSingle();
  if (!data) notFound();
  const c = data as Chronicle & {
    leagues: { name: string; slug: string; game_system: string | null } | null;
    profiles: { display_name: string } | null;
  };
  const cronicaShare = shareCronica({ title: c.title, excerpt: c.excerpt });

  return (
    <div className="mx-auto max-w-3xl px-4 pb-12">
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
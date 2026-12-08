import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Chronicle } from "@/lib/types";
import { RichText } from "@/components/RichText";
import { fmtDate } from "@/lib/format";
import { ShareButtons } from "@/components/ShareButtons";
import { SocialBlock } from "@/components/SocialBlock";
import { AdminActions } from "@/components/AdminActions";
import { absoluteUrl } from "@/lib/site";
import { socialMetadata } from "@/lib/og-meta";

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
  const { data } = await supabase.from("chronicles").select("*, leagues(name, slug), profiles(display_name)").eq("slug", slug).maybeSingle();
  if (!data) notFound();
  const c = data as Chronicle & { leagues: { name: string; slug: string } | null; profiles: { display_name: string } | null };

  return (
    <div className="mx-auto max-w-3xl px-4 pt-10">
      <div className="mb-4 flex items-center justify-between gap-3 text-sm">
        <Link href="/cronicas" className="btn btn-ghost btn-sm">Diario</Link>
        <span className="text-muted">
          {fmtDate(c.published_at)}
          {c.leagues && <> · <Link href={`/ligas/${c.leagues.slug}`}>{c.leagues.name}</Link></>}
        </span>
      </div>
      <div className="mb-4 flex flex-col items-center gap-3">
        <ShareButtons url={absoluteUrl(`/cronicas/${slug}`)} title={c.title} text={c.excerpt || c.title} />
        <AdminActions actions={[{ href: `/admin/cronicas/${c.id}`, label: "Editar crónica", variant: "btn-blood" }]} />
      </div>
      <article className="parchment">
        <h1 className="!mt-0 !text-4xl md:!text-5xl">{c.title}</h1>
        {c.profiles && <p className="mb-5 text-[#6b5328]">Escrito por {c.profiles.display_name}</p>}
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

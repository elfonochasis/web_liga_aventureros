import type { Metadata } from "next";
import { Icon } from "@/components/Icon";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import type { Chronicle } from "@/lib/types";
import { Empty, PageHeading, Panel } from "@/components/ui";
import { AdminActions } from "@/components/AdminActions";
import { fmtDate } from "@/lib/format";

export const metadata: Metadata = { title: "Crónicas" };

export default async function ChroniclesPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("chronicles")
    .select("*, leagues(name, slug)")
    .eq("published", true)
    .order("published_at", { ascending: false });
  const chronicles = (data ?? []) as (Chronicle & { leagues: { name: string; slug: string } | null })[];

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <PageHeading icon="scroll-unfurled" title="Crónicas de la Liga" subtitle="La historia del reino, contada por quienes sobrevivieron para escribirla." />
      <AdminActions
        className="mb-8"
        actions={[
          { href: "/admin/cronicas#nueva", label: "Nueva crónica", variant: "btn-blood" },
          { href: "/admin/cronicas", label: "Scriptorium" },
        ]}
      />
      {chronicles.length === 0 && <Empty>Los cronistas aún no han publicado nada.</Empty>}
      <div className="flex flex-col gap-8">
        {chronicles.map((c) => (
          <Link key={c.id} href={`/cronicas/${c.slug}`} className="card-link hover:no-underline">
            <Panel>
              <div className="flex flex-col gap-5 md:flex-row">
                {c.cover_url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={c.cover_url} alt="" className="h-40 w-full border border-gold-dark object-cover md:w-56" />
                )}
                <div>
                  <p className="text-xs text-muted">
                    {fmtDate(c.published_at)}
                    {c.leagues && <> · {c.leagues.name}</>}
                  </p>
                  <h2 className="mt-1 text-2xl">{c.title}</h2>
                  {c.excerpt && <p className="subtitle-flavor mt-3 not-italic text-bone/85">{c.excerpt}</p>}
                  <p className="mt-4 font-heading text-xs tracking-widest text-gold"><Icon name="quill-ink" /> LEER LA CRÓNICA →</p>
                </div>
              </div>
            </Panel>
          </Link>
        ))}
      </div>
    </div>
  );
}

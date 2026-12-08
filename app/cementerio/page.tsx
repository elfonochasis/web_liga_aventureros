import type { Metadata } from "next";
import { Icon } from "@/components/Icon";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import type { FallenHero } from "@/lib/types";
import { Empty, PageHeading } from "@/components/ui";
import { fmtDate } from "@/lib/format";

export const metadata: Metadata = { title: "Cementerio de los Héroes" };

export default async function GraveyardPage() {
  const supabase = await createClient();
  const { data } = await supabase.from("fallen_heroes").select("*").order("died_at", { ascending: false });
  const fallen = (data ?? []) as FallenHero[];

  return (
    <div className="graveyard min-h-screen">
      <div className="mx-auto max-w-6xl px-4 py-12">
        <PageHeading
          title="Cementerio de los Héroes"
          subtitle="Aquí descansan quienes dieron su vida persiguiendo gloria, oro o una causa justa. Que la tierra les sea leve."
        >
          <Icon name="graveyard" size={96} className="mx-auto mb-4 text-[#9fb0c4] opacity-80" />
          <div className="flex justify-center gap-6" aria-hidden>
            <span className="candle" /><span className="candle" /><span className="candle" />
          </div>
        </PageHeading>

        {fallen.length === 0 && <Empty>El camposanto está vacío. Por ahora.</Empty>}

        <div className="grid items-start gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {fallen.map((f) => (
            <Link key={f.id} href={`/heroes/${f.id}`} className="card-link">
              <article className="tomb">
                <Icon name="grim-reaper" size={32} className="mx-auto mb-1 text-[#a9a499]" />
                <p className="tomb-rip">R.I.P.</p>
                <h2 className="tomb-name">{f.name}</h2>
                <p className="text-sm text-[#bdb8ac]">
                  {[f.ancestry, f.class].filter(Boolean).join(" ")} · nivel {f.level}
                </p>
                <p className="mt-2 text-xs tracking-widest text-[#a9a499]">
                  {fmtDate(f.created_at, { month: "short", year: "numeric" })} – {fmtDate(f.died_at, { month: "short", year: "numeric" })}
                </p>
                <div className="mx-auto my-3 h-[2px] w-2/3 bg-[#3f3d39]" />
                {f.death_cause && <p className="text-sm text-[#e3dfd5]">{f.death_cause}</p>}
                {f.adventure_title && <p className="mt-1 text-xs text-[#a9a499]">en «{f.adventure_title}»</p>}
                {f.epitaph && <p className="tomb-epitaph mt-3">“{f.epitaph}”</p>}
                <p className="mt-4 text-xs text-[#9a958a]">
                  {f.group_name ? `${f.group_name} · ` : ""}jugado por {f.player_name}
                </p>
              </article>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

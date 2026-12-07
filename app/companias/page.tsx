import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import type { Group } from "@/lib/types";
import { Empty, PageHeading, Panel } from "@/components/ui";

export const metadata: Metadata = { title: "Compañías del reino" };

type DirGroup = Group & { profiles: { display_name: string } | null };

export default async function CompaniasPage({
  searchParams,
}: {
  searchParams: Promise<{ region?: string; q?: string }>;
}) {
  const sp = await searchParams;
  const supabase = await createClient();
  const [{ data: regionRows }, filtered] = await Promise.all([
    supabase.from("groups").select("region").not("region", "is", null),
    (() => {
      let q = supabase.from("groups").select("*, profiles(display_name)").order("name");
      if (sp.region) q = q.ilike("region", `%${sp.region.replace(/[%_]/g, "")}%`);
      if (sp.q) q = q.ilike("name", `%${sp.q.replace(/[%_]/g, "")}%`);
      return q;
    })(),
  ]);
  const groups = (filtered.data ?? []) as DirGroup[];
  const regions = [...new Set((regionRows ?? []).map((r) => r.region).filter(Boolean) as string[])].sort();

  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <PageHeading title="Compañías del reino" subtitle="Mesas repartidas por la geografía de la Marca. Las partidas se juegan en físico; aquí queda constancia." icon="swords-emblem" />

      <form className="mb-8 grid gap-3 sm:grid-cols-[1fr_14rem_auto]" action="/companias">
        <label className="field">
          <span>Buscar por nombre</span>
          <input className="input" name="q" defaultValue={sp.q ?? ""} />
        </label>
        <label className="field">
          <span>Región</span>
          <select className="input" name="region" defaultValue={sp.region ?? ""}>
            <option value="">Todas</option>
            {regions.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        </label>
        <button type="submit" className="btn self-end">Filtrar</button>
      </form>

      <Panel>
        {groups.length === 0 && <Empty>No hay compañías que coincidan.</Empty>}
        <ul className="rows">
          {groups.map((g) => (
            <li key={g.id} className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <Link href={`/grupos/${g.id}`} className="font-heading text-lg">{g.name}</Link>
                {g.motto && <p className="subtitle-flavor text-sm">«{g.motto}»</p>}
                <p className="text-sm text-muted">
                  {[g.city, g.province, g.region].filter(Boolean).join(" · ") || "Sin región"}
                  {" · "}Dir. {g.profiles?.display_name ?? "—"}
                </p>
              </div>
              <Link href={`/grupos/${g.id}`} className="btn btn-ghost btn-sm">Ver ficha</Link>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}

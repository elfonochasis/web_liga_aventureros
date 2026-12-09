import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { Flash, PageHeading, Panel } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import type { Hero } from "@/lib/types";
import { canLevelUp, xpToNextLevel } from "@/lib/rules";
import { getBundleAsync } from "@/lib/rules/db";
import { fmtNum } from "@/lib/format";
import { confirmLevelUp } from "./actions";

export const metadata: Metadata = { title: "Subida de nivel" };

export default async function HeroLevelUpPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; err?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const { supabase, user } = await requireRole("any", `/jugador/heroes/${id}/nivel`);
  const { data } = await supabase.from("heroes").select("*").eq("id", id).eq("owner_id", user.id).maybeSingle();
  if (!data) notFound();
  const hero = data as Hero;

  const bundle = await getBundleAsync(hero.game_system);
  const cls =
    bundle.classes.find((c) => c.id === hero.class || c.name === hero.class) ??
    bundle.classes.find((c) => c.name.toLowerCase() === String(hero.class ?? "").toLowerCase());

  let leagueMax: number | null = null;
  if (hero.group_id) {
    const { data: entry } = await supabase
      .from("league_entries")
      .select("leagues(max_level)")
      .eq("group_id", hero.group_id)
      .eq("status", "aprobada")
      .limit(1)
      .maybeSingle();
    leagueMax = (entry as { leagues?: { max_level?: number | null } | null } | null)?.leagues?.max_level ?? null;
  }

  const need = cls ? xpToNextLevel(cls, hero.level) : null;
  const ready = cls ? canLevelUp(cls, hero.level, hero.xp, leagueMax) : false;
  const prog = cls?.progression?.find((p) => p.level === hero.level + 1);

  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <Link href={`/jugador/heroes/${id}`} className="btn btn-ghost btn-sm mb-6">
        ← {hero.name}
      </Link>
      <PageHeading
        title="Subida de nivel"
        subtitle={`${hero.name} · nv ${hero.level}. Gasta PX para subir de nivel cuando la hoja no esté validada.`}
        icon="upgrade"
      />
      <Flash ok={sp.ok} err={sp.err} />
      <Panel>
        <dl className="mb-4 text-sm">
          <div className="stat-line">
            <dt>PX actuales</dt>
            <dd>{fmtNum(hero.xp)}</dd>
          </div>
          <div className="stat-line">
            <dt>Para nivel {hero.level + 1}</dt>
            <dd>{need == null ? "Tope alcanzado" : fmtNum(need)}</dd>
          </div>
          <div className="stat-line">
            <dt>Clase</dt>
            <dd>
              {cls?.name ?? hero.class} · DG d{cls?.hitDie ?? "?"}
            </dd>
          </div>
        </dl>
        {prog?.features?.length ? (
          <div className="mb-4">
            <p className="label">Rasgos al subir</p>
            <ul className="list-disc pl-5 text-sm text-bone">
              {prog.features.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          </div>
        ) : null}
        {ready ? (
          <form action={confirmLevelUp}>
            <input type="hidden" name="hero_id" value={hero.id} />
            <p className="mb-3 text-sm text-muted">
              Se tirará 1d{cls?.hitDie} + modificador de CON y se sumará a tus PG máximos.
            </p>
            <SubmitButton variant="btn-blood">Confirmar subida a nivel {hero.level + 1}</SubmitButton>
          </form>
        ) : (
          <p className="text-muted">
            {need == null
              ? "Has alcanzado el nivel máximo permitido."
              : `Te faltan ${fmtNum(Math.max(0, need - hero.xp))} PX.`}
          </p>
        )}
      </Panel>
    </div>
  );
}

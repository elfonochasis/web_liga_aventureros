import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { Flash, PageHeading, Panel } from "@/components/ui";
import { FeatureRuleCard } from "@/components/RuleCard";
import { SubmitButton } from "@/components/SubmitButton";
import type { Hero } from "@/lib/types";
import { attrModFor, canLevelUp, resolveGameSystem, xpToNextLevel } from "@/lib/rules";
import { classFeaturesGainedAtLevel } from "@/lib/heroes/abilities";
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

  const system = resolveGameSystem(hero.game_system);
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
  const nextLevel = hero.level + 1;
  const gainedFeatures = classFeaturesGainedAtLevel(cls, nextLevel);
  const conMod = attrModFor(system, hero.attr_con);
  const hitDie = cls?.hitDie ?? 8;
  const hpMin = Math.max(1, 1 + conMod);
  const hpMaxGain = Math.max(1, hitDie + conMod);

  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <Link href={`/jugador/heroes/${id}`} className="btn btn-ghost btn-sm mb-6">
        ← {hero.name}
      </Link>
      <PageHeading
        title="Subida de nivel"
        subtitle={`${hero.name} · nv ${hero.level}. Se calculan PG y se otorgan rasgos del nivel.`}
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
            <dt>Para nivel {nextLevel}</dt>
            <dd>{need == null ? "Tope alcanzado" : fmtNum(need)}</dd>
          </div>
          <div className="stat-line">
            <dt>Clase</dt>
            <dd>
              {cls?.name ?? hero.class} · DG d{hitDie}
            </dd>
          </div>
          <div className="stat-line">
            <dt>PG estimados</dt>
            <dd>
              1d{hitDie} {conMod >= 0 ? `+${conMod}` : conMod} CON → {hpMin}–{hpMaxGain} PG
            </dd>
          </div>
        </dl>
        {gainedFeatures.length ? (
          <div className="mb-4">
            <p className="label mb-2">Rasgos al alcanzar nivel {nextLevel}</p>
            <ul className="flex flex-col gap-1">
              {gainedFeatures.map((f) => (
                <li key={f}>
                  <FeatureRuleCard title={f} description={f} source="class" level={nextLevel} />
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="mb-4 text-sm text-muted">Este nivel no añade rasgos nuevos de catálogo (solo PG).</p>
        )}
        {ready ? (
          <form action={confirmLevelUp}>
            <input type="hidden" name="hero_id" value={hero.id} />
            <p className="mb-3 text-sm text-muted">
              Se tirará 1d{hitDie} + modificador de CON ({system}) y se sumará a tus PG. La hoja dejará de estar
              validada.
            </p>
            <SubmitButton variant="btn-blood">Confirmar subida a nivel {nextLevel}</SubmitButton>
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

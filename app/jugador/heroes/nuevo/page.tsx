import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { Flash, PageHeading, Panel } from "@/components/ui";
import { HeroWizard } from "@/components/HeroWizard";
import { resolveGameSystem, type GameSystemId } from "@/lib/rules";
import { loadWizardCatalogs } from "@/lib/rules/db";

export const metadata: Metadata = { title: "Forjar héroe" };

export default async function NuevoHeroePage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; err?: string; system?: string }>;
}) {
  const sp = await searchParams;
  const { supabase, user } = await requireRole("any", "/jugador/heroes/nuevo");
  const { data: memberships } = await supabase
    .from("group_members")
    .select("group_id, groups(id, name)")
    .eq("player_id", user.id);
  const groups = (memberships ?? [])
    .map((m) => m.groups as unknown as { id: string; name: string } | null)
    .filter(Boolean) as { id: string; name: string }[];

  // Si pertenece a una compañía en una liga, sugerir su sistema
  let defaultSystem: GameSystemId = resolveGameSystem(sp.system);
  if (groups.length) {
    const { data: entries } = await supabase
      .from("league_entries")
      .select("leagues(game_system)")
      .in(
        "group_id",
        groups.map((g) => g.id),
      )
      .eq("status", "aprobada")
      .limit(1);
    const sys = (entries?.[0]?.leagues as unknown as { game_system?: string } | null)?.game_system;
    if (sys) defaultSystem = resolveGameSystem(sys);
  }

  const catalogsBySystem = await loadWizardCatalogs();

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <Link href="/jugador" className="btn btn-ghost btn-sm mb-8">← Mis héroes</Link>
      <PageHeading
        title="Forjar un nuevo héroe"
        subtitle="Ficha completa según Aventuras o Crónicas de la Marca del Este."
        icon="horned-helm"
      />
      <Flash ok={sp.ok} err={sp.err} />
      <Panel title="Asistente de creación" icon="quill-ink">
        <HeroWizard groups={groups} defaultSystem={defaultSystem} catalogsBySystem={catalogsBySystem} />
      </Panel>
    </div>
  );
}

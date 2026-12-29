import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { Flash, PageHeading, Panel } from "@/components/ui";
import { HeroWizard, type LeagueForgeContext } from "@/components/HeroWizard";
import { resolveGameSystem, type GameSystemId } from "@/lib/rules";
import { loadWizardCatalogs } from "@/lib/rules/db";
import type { League, LeagueEquipmentPack } from "@/lib/types";

export const metadata: Metadata = { title: "Forjar héroe" };

export default async function NuevoHeroePage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; err?: string; system?: string; liga?: string }>;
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

  // Sin ?liga: si la compañía juega una liga activa, se forja para ella desde el principio
  // (si no, una liga que solo admite héroes propios lo rechazaría al pulsar «Forjar»).
  let leagueChoices: { slug: string; name: string }[] = [];
  if (!sp.liga && groups.length) {
    const { data: entries } = await supabase
      .from("league_entries")
      .select("leagues!inner(slug, name, status)")
      .in(
        "group_id",
        groups.map((g) => g.id),
      )
      .eq("status", "aprobada")
      .in("leagues.status", ["inscripcion", "en_curso"]);
    const seen = new Map<string, string>();
    for (const e of entries ?? []) {
      const L = e.leagues as unknown as { slug: string; name: string } | null;
      if (L) seen.set(L.slug, L.name);
    }
    leagueChoices = [...seen].map(([slug, name]) => ({ slug, name }));
    if (leagueChoices.length === 1) redirect(`/jugador/heroes/nuevo?liga=${encodeURIComponent(leagueChoices[0].slug)}`);
  }

  let leagueCtx: LeagueForgeContext | null = null;
  let packs: LeagueEquipmentPack[] = [];
  let preferredGroupId = "";

  if (sp.liga) {
    const { data: leagueRow } = await supabase.from("leagues").select("*").eq("slug", sp.liga).maybeSingle();
    if (leagueRow) {
      const L = leagueRow as League;
      leagueCtx = {
        id: L.id,
        slug: L.slug,
        name: L.name,
        game_system: resolveGameSystem(L.game_system),
        starting_level: L.starting_level ?? 1,
        max_level: L.max_level,
        allowed_class_ids: L.allowed_class_ids,
        allowed_species_ids: L.allowed_species_ids,
        allowed_alignments: L.allowed_alignments,
        attr_methods: L.attr_methods?.length ? L.attr_methods : ["3d6", "4d6"],
        equipment_mode: L.equipment_mode === "packs" ? "packs" : "free",
        hero_creation_guidelines: L.hero_creation_guidelines,
      };
      const { data: packRows } = await supabase
        .from("league_equipment_packs")
        .select("*")
        .eq("league_id", L.id)
        .eq("active", true)
        .order("sort_index")
        .order("name");
      packs = (packRows ?? []) as LeagueEquipmentPack[];

      if (groups.length) {
        const { data: entries } = await supabase
          .from("league_entries")
          .select("group_id")
          .eq("league_id", L.id)
          .eq("status", "aprobada")
          .in(
            "group_id",
            groups.map((g) => g.id),
          )
          .limit(1);
        preferredGroupId = (entries?.[0]?.group_id as string | undefined) ?? "";
      }
    }
  }

  // Si pertenece a una compañía en una liga, sugerir su sistema
  let defaultSystem: GameSystemId = leagueCtx?.game_system ?? resolveGameSystem(sp.system);
  if (!leagueCtx && groups.length) {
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

  const kitSystem = leagueCtx?.game_system ?? defaultSystem;
  const { data: kitRows } = await supabase
    .from("equipment_pack_presets")
    .select("*")
    .eq("active", true)
    .eq("game_system", kitSystem)
    .order("sort_index")
    .order("name");
  const kitPresets: LeagueEquipmentPack[] = (kitRows ?? []).map((k) => ({
    id: k.id as string,
    league_id: "",
    name: k.name as string,
    description: (k.description as string | null) ?? null,
    gold: Number(k.gold) || 0,
    items: (k.items as LeagueEquipmentPack["items"]) ?? [],
    class_ids: (k.class_ids as string[] | null) ?? null,
    active: true,
    sort_index: Number(k.sort_index) || 0,
    created_at: (k.created_at as string) ?? "",
  }));

  const catalogsBySystem = await loadWizardCatalogs();
  const title = leagueCtx ? `Forjar para ${leagueCtx.name}` : "Forjar un nuevo héroe";
  const subtitle = leagueCtx
    ? `Forja acorde a ${leagueCtx.name}: nivel ${leagueCtx.starting_level}${leagueCtx.equipment_mode === "packs" ? ", equipo por packs" : ", equipo libre"}.`
    : "Elige Aventuras o Crónicas y completa la ficha paso a paso.";

  return (
    <div className="page-shell mx-auto max-w-6xl px-4 py-6">
      <Link href="/jugador" className="btn btn-ghost btn-sm mb-2">
        ← Mis héroes
      </Link>
      <PageHeading title={title} subtitle={subtitle} icon="horned-helm" helpKey="forja" />
      <Flash ok={sp.ok} err={sp.err} />
      {sp.liga && !leagueCtx && (
        <p className="dialog-box err mb-4 text-sm">
          No encontramos la Liga «{sp.liga}». Puedes forjar igual; revisa el enlace con tu Director o elige liga desde la ficha de la Liga.
        </p>
      )}
      {leagueChoices.length > 1 && (
        <div className="dialog-box mb-4">
          <p className="text-sm">Tu compañía juega varias ligas. Forja para una de ellas y el héroe cumplirá sus reglas desde el principio:</p>
          <p className="mt-2 flex flex-wrap gap-2">
            {leagueChoices.map((l) => (
              <Link key={l.slug} href={`/jugador/heroes/nuevo?liga=${encodeURIComponent(l.slug)}`} className="btn btn-sm">
                {l.name}
              </Link>
            ))}
          </p>
        </div>
      )}
      <Panel title="Asistente de creación" icon="quill-ink">
        <HeroWizard
          groups={groups}
          defaultSystem={defaultSystem}
          catalogsBySystem={catalogsBySystem}
          league={leagueCtx}
          packs={packs}
          kitPresets={leagueCtx?.equipment_mode === "packs" ? [] : kitPresets}
          preferredGroupId={preferredGroupId || (groups.length === 1 ? groups[0].id : "")}
        />
      </Panel>
    </div>
  );
}

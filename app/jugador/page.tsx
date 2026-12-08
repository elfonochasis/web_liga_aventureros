import type { Metadata } from "next";
import { Icon, type GameIconName } from "@/components/Icon";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import type { DirectorRequest, Hero, HeroStatus } from "@/lib/types";
import {
  Empty,
  Flash,
  HeroStatusBadge,
  LevelUpReadyBadge,
  PageHeading,
  Panel,
  Portrait,
  ValidatedBadge,
} from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { joinGroup, leaveGroup, requestDirector, updateProfile } from "./actions";
import { directorRequestStatusLabel, roleLabel } from "@/lib/format";
import { loadWizardCatalogs } from "@/lib/rules/db";
import { heroesReadyToLevelUp } from "@/lib/heroes/level-ready";

export const metadata: Metadata = { title: "Mis héroes" };

const sections: { status: HeroStatus; title: string; empty: string; icon: GameIconName }[] = [
  { status: "activo", icon: "crossed-swords", title: "Héroes en activo", empty: "No tienes héroes en activo. ¡Forja uno!" },
  { status: "retirado", icon: "beer-stein", title: "Retirados", empty: "Ninguno de tus héroes se ha retirado." },
  { status: "caido", icon: "tombstone", title: "Caídos en combate", empty: "Ninguno de tus héroes ha caído. Que siga así." },
];

export default async function PlayerPage({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const sp = await searchParams;
  const { supabase, user, profile } = await requireRole("any", "/jugador");

  const [{ data: h }, { data: m }, { data: reqData }, { data: followsData }, catalogs] = await Promise.all([
    supabase.from("heroes").select("*, groups(name)").eq("owner_id", user.id).order("created_at", { ascending: false }),
    supabase.from("group_members").select("groups(id, name, motto)").eq("player_id", user.id),
    profile.role === "jugador"
      ? supabase
          .from("director_requests")
          .select("*")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    supabase
      .from("group_follows")
      .select("group_id, groups(id, name, motto)")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    loadWizardCatalogs(),
  ]);
  const heroes = (h ?? []) as (Hero & { groups: { name: string } | null })[];
  const groups = ((m ?? []) as unknown as { groups: { id: string; name: string; motto: string | null } | null }[])
    .map((x) => x.groups)
    .filter((g): g is { id: string; name: string; motto: string | null } => !!g);
  const following = ((followsData ?? []) as unknown as { groups: { id: string; name: string; motto: string | null } | null }[])
    .map((x) => x.groups)
    .filter((g): g is { id: string; name: string; motto: string | null } => !!g);
  const latestRequest = (reqData as DirectorRequest | null) ?? null;
  const canRequestDirector = profile.role === "jugador" && latestRequest?.status !== "pendiente";

  const groupIds = [...new Set(heroes.map((x) => x.group_id).filter(Boolean))] as string[];
  let leagueMaxByGroup: { group_id: string; max_level: number | null }[] = [];
  if (groupIds.length) {
    const { data: entries } = await supabase
      .from("league_entries")
      .select("group_id, leagues(max_level)")
      .in("group_id", groupIds)
      .eq("status", "aprobada");
    leagueMaxByGroup = (entries ?? []).map((e) => ({
      group_id: e.group_id as string,
      max_level: (e as { leagues?: { max_level?: number | null } | null }).leagues?.max_level ?? null,
    }));
  }
  const readyLevel = heroesReadyToLevelUp(heroes, catalogs, leagueMaxByGroup);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12">
      <PageHeading icon="horned-helm" title="Mis héroes" subtitle={`${profile.display_name}, ${roleLabel[profile.role].toLowerCase()} de la Liga`} />
      <Flash ok={sp.ok} err={sp.err} />

      <div className="grid gap-10 lg:grid-cols-3">
        <div className="flex flex-col gap-10 lg:col-span-2">
          {sections.map((s) => {
            const list = heroes.filter((x) => x.status === s.status);
            return (
              <Panel key={s.status} icon={s.icon} title={s.title} className={s.status === "caido" ? "graveyard" : ""}>
                {list.length === 0 && <Empty>{s.empty}</Empty>}
                <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 md:grid-cols-4">
                  {list.map((hero) => (
                    <Link
                      key={hero.id}
                      href={readyLevel.has(hero.id) ? `/jugador/heroes/${hero.id}/nivel` : `/jugador/heroes/${hero.id}`}
                      className="card-link text-center hover:no-underline"
                    >
                      <Portrait name={hero.name} url={hero.portrait_url} fallen={hero.status === "caido"} />
                      <p className="mt-2 font-heading text-gold-bright">{hero.name}</p>
                      <p className="text-xs text-muted">
                        {[hero.ancestry, hero.class].filter(Boolean).join(" ")} · nv {hero.level}
                      </p>
                      <p className="text-xs text-muted">{hero.groups?.name ?? "Errante"}</p>
                      <div className="mt-2 flex flex-col items-center gap-1">
                        {hero.status === "activo" ? <ValidatedBadge validated={hero.validated} /> : <HeroStatusBadge status={hero.status} />}
                        {readyLevel.has(hero.id) && <LevelUpReadyBadge />}
                      </div>
                    </Link>
                  ))}
                </div>
              </Panel>
            );
          })}

          <Panel title="Forjar un nuevo héroe" icon="anvil-impact" id="nuevo">
            <p className="subtitle-flavor mb-5">
              Asistente completo según <span className="text-gold">Aventuras</span> o{" "}
              <span className="text-gold">Crónicas</span> de la Marca: atributos, equipo, objetos mágicos y grimoire.
            </p>
            <Link href="/jugador/heroes/nuevo" className="btn btn-blood inline-flex">
              <Icon name="anvil-impact" /> Abrir asistente
            </Link>
          </Panel>
        </div>

        <div className="flex flex-col gap-10">
          <Panel title="Mis compañías" icon="swords-emblem">
            {groups.length === 0 && <Empty>No perteneces a ninguna compañía.</Empty>}
            <ul className="mb-6 flex flex-col gap-3">
              {groups.map((g) => (
                <li key={g.id} className="flex items-center justify-between gap-2">
                  <div>
                    <Link href={`/grupos/${g.id}`} className="font-heading">{g.name}</Link>
                    {g.motto && <p className="subtitle-flavor text-sm">«{g.motto}»</p>}
                  </div>
                  <form action={leaveGroup}>
                    <input type="hidden" name="group_id" value={g.id} />
                    <SubmitButton variant="btn-ghost" className="btn-sm" pendingText="…">Abandonar</SubmitButton>
                  </form>
                </li>
              ))}
            </ul>
            {following.length > 0 && (
              <div className="mb-6">
                <p className="label mb-2">Siguiendo</p>
                <ul className="flex flex-col gap-2">
                  {following.map((g) => (
                    <li key={g.id}>
                      <Link href={`/grupos/${g.id}`} className="font-heading text-gold-bright">
                        {g.name}
                      </Link>
                      {g.motto && <span className="text-sm text-muted"> · «{g.motto}»</span>}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <form action={joinGroup} className="flex flex-col gap-3">
              <label className="field">
                <span>Código de invitación</span>
                <input className="input font-heading uppercase tracking-widest" name="code" maxLength={12} placeholder="A1B2C3D4" required />
                <small>Pídeselo al director de tu grupo.</small>
              </label>
              <SubmitButton pendingText="Llamando a la puerta…"><Icon name="key" /> Unirse a la compañía</SubmitButton>
            </form>
          </Panel>

          <Panel title="Mi perfil" icon="hood">
            <form action={updateProfile} className="flex flex-col gap-4">
              <label className="field">
                <span>Nombre de jugador</span>
                <input className="input" name="display_name" defaultValue={profile.display_name} required maxLength={60} />
              </label>
              <label className="field">
                <span>Avatar (URL)</span>
                <input className="input" type="url" name="avatar_url" defaultValue={profile.avatar_url ?? ""} />
              </label>
              <label className="field">
                <span>Sobre mí</span>
                <textarea className="input" name="bio" rows={3} defaultValue={profile.bio ?? ""} />
              </label>
              <p className="text-sm text-muted">Rango: <span className="text-gold">{roleLabel[profile.role]}</span></p>
              <SubmitButton variant="btn-ghost">Guardar perfil</SubmitButton>
            </form>
          </Panel>

          {profile.role === "jugador" && (
            <Panel title="Mesa de Director" icon="scroll-unfurled">
              <p className="subtitle-flavor mb-4">
                Para fundar compañías, validar héroes e inscribirlas en ligas necesitas el rango de Director de Juego.
              </p>
              {latestRequest?.status === "pendiente" && (
                <p className="dialog-box mb-4">
                  <span className="dialog-icon">Liga:</span>
                  <span>Tu solicitud está {directorRequestStatusLabel.pendiente.toLowerCase()} ante el Gran Maestre.</span>
                </p>
              )}
              {latestRequest?.status === "rechazada" && (
                <p className="mb-4 text-sm text-muted">
                  La última solicitud fue rechazada
                  {latestRequest.decision_note ? `: «${latestRequest.decision_note}»` : "."} Puedes volver a pedir mesa.
                </p>
              )}
              {canRequestDirector && (
                <form action={requestDirector} className="flex flex-col gap-4">
                  <label className="field">
                    <span>Motivo (opcional)</span>
                    <textarea
                      className="input"
                      name="motivation"
                      rows={3}
                      maxLength={500}
                      placeholder="Qué mesa dirigirás, experiencia como DJ…"
                    />
                  </label>
                  <SubmitButton variant="btn-mana" pendingText="Enviando…">
                    <Icon name="scroll-unfurled" /> Solicitar rango de Director
                  </SubmitButton>
                </form>
              )}
              {profile.role === "jugador" && latestRequest?.status === "pendiente" && (
                <p className="mt-2 text-sm text-muted">Cuando te lo otorguen, la consola abrirá la Mesa del Director.</p>
              )}
            </Panel>
          )}

          {(profile.role === "director" || profile.role === "admin") && (
            <Panel title="Mesa de Director" icon="scroll-unfurled">
              <p className="subtitle-flavor mb-4">Ya puedes dirigir compañías desde tu mesa.</p>
              <Link href="/director" className="btn btn-mana inline-flex">
                <Icon name="crossed-swords" /> Ir a la Mesa del Director
              </Link>
            </Panel>
          )}
        </div>
      </div>
    </div>
  );
}

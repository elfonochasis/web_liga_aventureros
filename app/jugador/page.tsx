import type { Metadata } from "next";
import { Icon, type GameIconName } from "@/components/Icon";
import Link from "next/link";
import { QuestPath } from "@/components/QuestPath";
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
import { joinGroup, leaveGroup, requestDirector } from "./actions";
import { closePost, createPost } from "@/app/reclutamiento/actions";
import { submitLeagueFeedback, submitPlayerMissionFeedback } from "./feedback-actions";
import type { RecruitmentPost } from "@/lib/types";
import { heroIdentityLine } from "@/lib/heroes/fields";
import { RatingScale } from "@/components/RatingScale";
import { directorRequestStatusLabel, roleLabel } from "@/lib/format";
import { getBundle } from "@/lib/rules";
import { heroesReadyToLevelUp } from "@/lib/heroes/level-ready";
import { groupPublicPath } from "@/lib/slugs";

export const metadata: Metadata = { title: "Mis héroes" };

const sections: { status: HeroStatus; title: string; empty: string; icon: GameIconName }[] = [
  {
    status: "activo",
    icon: "crossed-swords",
    title: "Héroes en activo",
    empty: "Aún no tienes Héroes en activo. Usa el asistente de abajo para forjar el primero; tu Director lo validará antes de jugar en Liga.",
  },
  { status: "retirado", icon: "beer-stein", title: "Retirados", empty: "Ningún Héroe tuyo se ha retirado todavía." },
  { status: "caido", icon: "tombstone", title: "Caídos en combate", empty: "Ningún Héroe tuyo ha caído. Que la mesa sea benévola." },
];

export default async function PlayerPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; err?: string; codigo?: string }>;
}) {
  const sp = await searchParams;
  // Enlace de invitación (/jugador?codigo=XXXX): rellena el código para unirse en un toque.
  const inviteCode = (sp.codigo ?? "").replace(/[^a-z0-9]/gi, "").slice(0, 12).toUpperCase();
  const { supabase, user, profile } = await requireRole("any", "/jugador");

  // Bundles estáticos bastan para badges de subida de nivel (evita cargar catálogos completos de BD).
  const catalogs = { aventuras: getBundle("aventuras"), cronicas: getBundle("cronicas") };

  const [{ data: h }, { data: m }, { data: reqData }, { data: followsData }, { data: myRecruitData }, { data: endedLeagues }, { data: myFb }] =
    await Promise.all([
      supabase.from("heroes").select("*, groups(name)").eq("owner_id", user.id).order("created_at", { ascending: false }),
      supabase.from("group_members").select("groups(id, slug, name, motto)").eq("player_id", user.id),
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
        .select("group_id, groups(id, slug, name, motto)")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("recruitment_posts")
        .select("*")
        .eq("author_id", user.id)
        .eq("kind", "player_seeking_table")
        .eq("status", "abierto")
        .order("created_at", { ascending: false }),
      supabase.from("leagues").select("id, name, slug, status").eq("status", "finalizada").order("ends_on", { ascending: false }).limit(8),
      supabase.from("mission_feedback").select("report_id").eq("author_id", user.id),
    ]);
  const myRecruitment = (myRecruitData ?? []) as RecruitmentPost[];
  const heroes = (h ?? []) as (Hero & { groups: { name: string } | null })[];
  const groups = ((m ?? []) as unknown as { groups: { id: string; slug: string; name: string; motto: string | null } | null }[])
    .map((x) => x.groups)
    .filter((g): g is { id: string; slug: string; name: string; motto: string | null } => !!g);
  const following = ((followsData ?? []) as unknown as { groups: { id: string; slug: string; name: string; motto: string | null } | null }[])
    .map((x) => x.groups)
    .filter((g): g is { id: string; slug: string; name: string; motto: string | null } => !!g);
  const latestRequest = (reqData as DirectorRequest | null) ?? null;
  const canRequestDirector = profile.role === "jugador" && latestRequest?.status !== "pendiente";
  const fbDone = new Set((myFb ?? []).map((r) => r.report_id as string));

  const groupIds = [...new Set([...heroes.map((x) => x.group_id).filter(Boolean), ...groups.map((g) => g.id)])] as string[];
  let leagueMaxByGroup: { group_id: string; max_level: number | null }[] = [];
  let dispatched: {
    assignment_id: string;
    title: string;
    player_brief: string | null;
    league_name: string;
    league_slug: string;
    assignment_status: string;
  }[] = [];
  let rateReports: { id: string; title: string; league_id: string }[] = [];
  if (groupIds.length) {
    const [{ data: entries }, { data: missions }, { data: reports }] = await Promise.all([
      supabase.from("league_entries").select("group_id, leagues(max_level)").in("group_id", groupIds).eq("status", "aprobada"),
      supabase
        .from("player_dispatched_missions")
        .select("assignment_id, title, player_brief, league_name, league_slug, assignment_status, group_id")
        .in("group_id", groupIds)
        .order("assigned_at", { ascending: false })
        .limit(12),
      supabase
        .from("mission_reports")
        .select("id, league_id, adventures(title)")
        .in("group_id", groupIds)
        .eq("status", "validado")
        .order("played_on", { ascending: false })
        .limit(8),
    ]);
    leagueMaxByGroup = (entries ?? []).map((e) => ({
      group_id: e.group_id as string,
      max_level: (e as { leagues?: { max_level?: number | null } | null }).leagues?.max_level ?? null,
    }));
    dispatched = (missions ?? []) as typeof dispatched;
    rateReports = (reports ?? [])
      .filter((r) => !fbDone.has(r.id))
      .map((r) => ({
        id: r.id,
        league_id: r.league_id,
        title: (r.adventures as { title?: string } | null)?.title ?? "Gesta",
      }));
  }
  const readyLevel = heroesReadyToLevelUp(heroes, catalogs, leagueMaxByGroup);
  const karma = (profile as { karma?: number }).karma ?? 0;
  const leaguesEnded = (endedLeagues ?? []) as { id: string; name: string; slug: string }[];

  return (
    <div className="mx-auto max-w-7xl px-4 py-12">
      <PageHeading
        icon="horned-helm"
        title="Mis héroes"
        subtitle={`Forja, compañías y misiones. ${profile.display_name} · ${roleLabel[profile.role]} · karma ${karma}`}
        helpKey="jugador"
      />
      <Flash ok={sp.ok} err={sp.err} />

      <QuestPath
        steps={[
          {
            title: "Únete a una compañía",
            hint: groups.length
              ? `Ya formas parte de ${groups[0].name}.`
              : inviteCode
                ? "Tu invitación ya está puesta: solo tienes que pulsar «Unirse»."
                : "Introduce el código que te da tu Director.",
            icon: "swords-emblem",
            done: groups.length > 0,
            action: (
              <form action={joinGroup} className="mt-3 flex flex-col gap-2">
                <label className="sr-only" htmlFor="quest-code">
                  Código de invitación
                </label>
                <input
                  id="quest-code"
                  className="input font-heading uppercase tracking-widest"
                  name="code"
                  maxLength={12}
                  placeholder="Código del Director"
                  required
                  defaultValue={inviteCode || undefined}
                />
                <SubmitButton variant="btn-blood" className="btn-sm w-full" pendingText="Llamando a la puerta…">
                  <Icon name="key" /> Unirse
                </SubmitButton>
                <Link href="/mesas?tab=recluta" className="text-center text-sm text-gold">
                  No tengo grupo: buscar mesa
                </Link>
              </form>
            ),
          },
          {
            title: "Forja tu héroe",
            hint: heroes.length ? "Tu héroe ya está en la hoja." : "Elige sistema, clase y atributos paso a paso.",
            icon: "anvil-impact",
            done: heroes.length > 0,
            href: "/jugador/heroes/nuevo",
            cta: "Forjar héroe",
          },
          {
            title: "Validación del Director",
            hint: heroes.some((x) => x.validated)
              ? "Tu Director ha revisado la ficha."
              : "Tu Director revisa la ficha antes de jugar. No tienes que hacer nada más.",
            icon: "wax-seal",
            done: heroes.some((x) => x.validated),
          },
          {
            title: "Entra en una liga",
            hint: leagueMaxByGroup.length
              ? "Tu compañía ya compite en una liga."
              : "Tu Director inscribe a la compañía. Mientras, echa un ojo a las ligas abiertas.",
            icon: "treasure-map",
            done: leagueMaxByGroup.length > 0,
            href: "/ligas",
            cta: "Ver ligas",
          },
        ]}
      />

      <div className="grid gap-10 lg:grid-cols-3">
        <div className="flex flex-col gap-10 lg:col-span-2">
          {/* 1. Lo principal de «Mis héroes»: los héroes, con la forja como una casilla más. */}
          {sections
            .filter((sec) => sec.status === "activo" || heroes.some((x) => x.status === sec.status))
            .map((s) => {
            const list = heroes.filter((x) => x.status === s.status);
            return (
              <Panel key={s.status} icon={s.icon} title={s.title} className={s.status === "caido" ? "graveyard" : ""}>
                {s.status === "activo" && list.length === 0 && <p className="mb-4 text-muted">{s.empty}</p>}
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
                        {heroIdentityLine({
                          game_system: hero.game_system,
                          class: hero.class,
                          ancestry: hero.ancestry,
                          extra: [`nv ${hero.level}`],
                        })}
                      </p>
                      <p className="text-xs text-muted">{hero.groups?.name ?? "Errante"}</p>
                      <div className="mt-2 flex flex-col items-center gap-1">
                        {hero.status === "activo" ? <ValidatedBadge validated={hero.validated} /> : <HeroStatusBadge status={hero.status} />}
                        {readyLevel.has(hero.id) && <LevelUpReadyBadge />}
                      </div>
                    </Link>
                  ))}
                  {s.status === "activo" && (
                    <Link
                      href="/jugador/heroes/nuevo"
                      id="nuevo"
                      className="forge-slot card-link text-center hover:no-underline"
                      aria-label="Forjar un nuevo héroe"
                    >
                      <span className="forge-slot__frame">
                        <Icon name="anvil-impact" size={48} />
                      </span>
                      <span className="mt-2 block font-heading text-gold">Forjar héroe</span>
                      <span className="block text-xs text-muted">Aventuras o Crónicas, paso a paso</span>
                    </Link>
                  )}
                </div>
              </Panel>
            );
          })}

          {dispatched.length > 0 && (
            <Panel title="Misiones de tu compañía" icon="treasure-map">
              <p className="mb-4 text-sm text-muted">
                Tu Director recibió la Aventura completa. Aquí solo ves el resumen para jugadores: prepara la mesa y habla con él si necesitas el material de DJ.
              </p>
              <ul className="flex flex-col gap-4">
                {dispatched.map((m) => (
                  <li key={m.assignment_id} className="border-b border-stone-light pb-3">
                    <p className="font-heading text-lg text-gold-bright">{m.title}</p>
                    <p className="text-sm text-muted">
                      {m.league_name} · {m.assignment_status}
                    </p>
                    {m.player_brief && <p className="mt-2 text-sm text-bone whitespace-pre-wrap">{m.player_brief}</p>}
                  </li>
                ))}
              </ul>
            </Panel>
          )}

          {/* 3. Valoraciones: un único panel, cada formulario plegado tras su título. */}
          {(rateReports.length > 0 || leaguesEnded.length > 0) && (
            <Panel title={`Valoraciones pendientes (${Math.min(rateReports.length, 3) + Math.min(leaguesEnded.length, 2)})`} icon="quill-ink">
              <p className="mb-3 text-sm text-muted">
                Tu nota del 1 al 5 ayuda al Consejo a pulir Aventuras y ligas. Abre la que quieras valorar.
              </p>
              <div className="rows">
                {rateReports.slice(0, 3).map((r) => (
                  <details key={r.id} className="fold">
                    <summary className="fold__summary">
                      <span className="min-w-0">
                        <span className="block font-heading text-gold">{r.title}</span>
                        <span className="block text-sm text-muted">Gesta validada · ¿cómo fue la mesa?</span>
                      </span>
                      <span className="btn btn-ghost btn-sm shrink-0" aria-hidden>Valorar</span>
                    </summary>
                    <form action={submitPlayerMissionFeedback} className="pt-3">
                      <input type="hidden" name="report_id" value={r.id} />
                      <input type="hidden" name="back" value="/jugador" />
                      <RatingScale name="rating" label="¿Cómo fue la mesa?" />
                      <label className="field mt-2">
                        <span>Nota (opcional)</span>
                        <input className="input" name="body" maxLength={280} />
                      </label>
                      <SubmitButton className="btn-sm mt-3">Enviar valoración</SubmitButton>
                    </form>
                  </details>
                ))}
                {leaguesEnded.slice(0, 2).map((L) => (
                  <details key={L.id} className="fold">
                    <summary className="fold__summary">
                      <span className="min-w-0">
                        <span className="block font-heading text-gold-bright">{L.name}</span>
                        <span className="block text-sm text-muted">Liga finalizada · encuesta de temporada</span>
                      </span>
                      <span className="btn btn-ghost btn-sm shrink-0" aria-hidden>Valorar</span>
                    </summary>
                    <form action={submitLeagueFeedback} className="pt-3">
                      <input type="hidden" name="league_id" value={L.id} />
                      <input type="hidden" name="back" value="/jugador" />
                      <RatingScale name="rating" label="Valoración de la liga" />
                      <label className="field mt-2">
                        <span>Comentario (opcional)</span>
                        <input className="input" name="body" maxLength={400} />
                      </label>
                      <SubmitButton className="btn-sm mt-3">Enviar encuesta</SubmitButton>
                    </form>
                  </details>
                ))}
              </div>
            </Panel>
          )}
        </div>

        <div className="flex flex-col gap-10">
          <Panel title="Mis compañías" icon="swords-emblem" id="unirse">
            {groups.length === 0 && (
              <Empty>
                Aún no perteneces a ninguna Compañía. Pide a tu Director el código de invitación e introdúcelo abajo.
              </Empty>
            )}
            <ul className="mb-6 flex flex-col gap-3">
              {groups.map((g) => (
                <li key={g.id} className="flex items-center justify-between gap-2">
                  <div>
                    <Link href={groupPublicPath(g.slug)} className="font-heading">{g.name}</Link>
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
                      <Link href={groupPublicPath(g.slug)} className="font-heading text-gold-bright">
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
                <small>Te lo da el Director de la Compañía (suele ser un código corto en mayúsculas).</small>
              </label>
              <SubmitButton pendingText="Llamando a la puerta…"><Icon name="key" /> Unirse a la compañía</SubmitButton>
            </form>
          </Panel>

          <Panel title="Busco mesa" icon="three-friends">
            <p className="subtitle-flavor mb-4">
              ¿Sin mesa cerca? Publica un cartel en el{" "}
              <Link href="/mesas?tab=recluta" className="text-gold">
                tablón de reclutamiento
              </Link>{" "}
              y otros aventureros o Directores podrán contactarte.
            </p>
            {myRecruitment.length > 0 && (
              <ul className="mb-5 flex flex-col gap-2">
                {myRecruitment.map((post) => (
                  <li key={post.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <Link href="/mesas?tab=recluta" className="font-heading text-gold-bright">
                      {post.title}
                    </Link>
                    <form action={closePost}>
                      <input type="hidden" name="post_id" value={post.id} />
                      <input type="hidden" name="back" value="/jugador" />
                      <SubmitButton variant="btn-ghost" className="btn-sm" pendingText="…">
                        Retirar
                      </SubmitButton>
                    </form>
                  </li>
                ))}
              </ul>
            )}
            <form action={createPost} className="flex flex-col gap-4">
              <input type="hidden" name="kind" value="player_seeking_table" />
              <input type="hidden" name="back" value="/jugador" />
              <label className="field">
                <span>Título</span>
                <input className="input" name="title" required maxLength={120} placeholder="Jugador veterano busca mesa presencial en León" />
              </label>
              <label className="field">
                <span>Modalidad</span>
                <select className="input" name="modality" defaultValue="ambas">
                  <option value="online">Online</option>
                  <option value="presencial">Presencial</option>
                  <option value="ambas">Online o presencial</option>
                </select>
              </label>
              <div className="grid gap-4 sm:grid-cols-3">
                <label className="field">
                  <span>Región</span>
                  <input className="input" name="region" />
                </label>
                <label className="field">
                  <span>Provincia</span>
                  <input className="input" name="province" />
                </label>
                <label className="field">
                  <span>Ciudad</span>
                  <input className="input" name="city" />
                </label>
              </div>
              <label className="field">
                <span>Presentación</span>
                <textarea className="input" name="body" rows={3} placeholder="Qué buscas, disponibilidad, sistemas que te gustan…" />
              </label>
              <label className="field">
                <span>Contacto</span>
                <input className="input" name="contact_note" placeholder="Cómo pueden escribirte" />
              </label>
              <label className="field">
                <span>Válido hasta (opcional)</span>
                <input className="input" type="date" name="expires_on" />
              </label>
              <SubmitButton pendingText="Publicando…">Publicar cartel</SubmitButton>
            </form>
          </Panel>

          <Panel title="Mi perfil" icon="hood" helpKey="cuenta_perfil">
            <p className="mb-3 text-sm text-muted">
              Gestiona tu avatar, bio y preferencias en{" "}
              <Link href="/cuenta" className="text-gold">
                Mi cuenta
              </Link>
              .
            </p>
            <Link href="/cuenta" className="btn btn-ghost btn-sm">
              Abrir cuenta
            </Link>
          </Panel>

          {profile.role === "jugador" && (
            <Panel title="Mesa de Director" icon="scroll-unfurled">
              <p className="subtitle-flavor mb-4">
                Si vas a fundar una Compañía, validar Héroes e inscribirla en una Liga, solicita aquí el rango de Director. El Gran Maestre revisará tu petición.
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

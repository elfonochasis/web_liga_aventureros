import type { Metadata } from "next";
import { Icon } from "@/components/Icon";
import Link from "next/link";
import { absoluteUrl } from "@/lib/site";
import { ShareMenu } from "@/components/ShareMenu";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import type { Adventure, EntryStatus, Group, Hero, League, MissionReport } from "@/lib/types";
import { Empty, EntryStatusBadge, Flash, HeroStatusBadge, Panel, Portrait, ReportStatusBadge, ValidatedBadge } from "@/components/ui";
import { ConfirmSubmitButton } from "@/components/ConfirmSubmitButton";
import { MesaOnlineLocationFields } from "@/components/MesaOnlineLocationFields";
import { SubmitButton } from "@/components/SubmitButton";
import {
  createReport,
  directorEditHero,
  enrollLeague,
  regenerateInvite,
  removeMember,
  unlinkHero,
  updateGroup,
  validateHero,
  withdrawEntry,
} from "../../actions";
import { closePost, createPost } from "@/app/reclutamiento/actions";
import type { RecruitmentPost } from "@/lib/types";
import { fmtDate } from "@/lib/format";
import { heroIdentityLine } from "@/lib/heroes/fields";
import { groupPublicPath, heroPublicPath } from "@/lib/slugs";

export const metadata: Metadata = { title: "Gestionar compañía" };

export default async function ManageGroupPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; err?: string; adventure?: string; liga?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const path = `/director/grupos/${id}`;
  const { supabase, user, profile } = await requireRole(["director"], path);

  const { data } = await supabase.from("groups").select("*, group_invites(code)").eq("id", id).maybeSingle();
  if (!data) notFound();
  const group = data as Group & { group_invites: { code: string } | null };
  if (group.director_id !== user.id && profile.role !== "admin") notFound();

  const [{ data: m }, { data: h }, { data: e }, { data: l }, { data: r }, { data: recruitData }] = await Promise.all([
    supabase.from("group_members").select("player_id, joined_at, profiles(display_name)").eq("group_id", id),
    supabase.from("heroes").select("*, owner:profiles!heroes_owner_id_fkey(display_name)").eq("group_id", id).order("status").order("name"),
    supabase.from("league_entries").select("id, status, league_id, leagues(name, slug)").eq("group_id", id),
    supabase.from("leagues").select("*").in("status", ["inscripcion", "en_curso"]).order("starts_on"),
    supabase.from("mission_reports").select("*, adventures(title)").eq("group_id", id).order("played_on", { ascending: false }),
    supabase
      .from("recruitment_posts")
      .select("*")
      .eq("group_id", id)
      .eq("status", "abierto")
      .order("created_at", { ascending: false }),
  ]);
  const openRecruitment = (recruitData ?? []) as RecruitmentPost[];
  const members = (m ?? []) as unknown as { player_id: string; joined_at: string; profiles: { display_name: string } | null }[];
  const heroes = (h ?? []) as (Hero & { owner: { display_name: string } | null })[];
  const entries = (e ?? []) as unknown as { id: string; status: EntryStatus; league_id: string; leagues: { name: string; slug: string } | null }[];
  const openLeagues = ((l ?? []) as League[]).filter((lg) => !entries.some((en) => en.league_id === lg.id));
  const reports = (r ?? []) as (MissionReport & { adventures: { title: string } | null })[];

  const approvedLeagueIds = entries.filter((en) => en.status === "aprobada").map((en) => en.league_id);
  const { data: adv } = approvedLeagueIds.length
    ? await supabase.from("adventures").select("*").in("league_id", approvedLeagueIds).order("order_index")
    : { data: [] };
  const adventures = (adv ?? []) as Adventure[];
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="page-shell mx-auto max-w-7xl px-4 py-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link href="/director" className="btn btn-ghost btn-sm">← Dirigir</Link>
        <Link href={groupPublicPath(group.slug)} className="btn btn-ghost btn-sm">Ver página pública</Link>
      </div>
      <h1 className="title-tool mb-2 text-center text-3xl md:text-4xl">{group.name}</h1>
      {group.motto && <p className="subtitle-flavor mb-4 text-center text-lg">«{group.motto}»</p>}
      <Flash ok={sp.ok} err={sp.err} />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-10 lg:col-span-2">
          {/* -------- Informes -------- */}
          <Panel title="Registrar una misión" icon="treasure-map" id="informe">
            {adventures.length === 0 ? (
              <Empty>Necesitas una inscripción aprobada en una liga para registrar misiones.</Empty>
            ) : (
              <form action={createReport} className="grid gap-4 md:grid-cols-2">
                <input type="hidden" name="group_id" value={id} />
                <label className="field md:col-span-2">
                  <span>Aventura jugada</span>
                  <select
                    className="input"
                    name="adventure_id"
                    required
                    defaultValue={sp.adventure && adventures.some((a) => a.id === sp.adventure) ? sp.adventure : ""}
                  >
                    <option value="" disabled>— Elige la aventura —</option>
                    {approvedLeagueIds.map((lid) => {
                      const en = entries.find((x) => x.league_id === lid);
                      return (
                        <optgroup key={lid} label={en?.leagues?.name ?? "Liga"}>
                          {adventures.filter((a) => a.league_id === lid).map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.title}
                              {a.available_until ? ` · hasta ${a.available_until}` : ""}
                            </option>
                          ))}
                        </optgroup>
                      );
                    })}
                  </select>
                </label>
                <label className="field">
                  <span>Fecha de la sesión</span>
                  <input className="input" type="date" name="played_on" defaultValue={today} required />
                </label>
                <label className="field md:col-span-2">
                  <span>Relato de la sesión</span>
                  <textarea className="input" name="summary" rows={4} placeholder="Lo que contarán los bardos…" />
                </label>
                <div className="md:col-span-2 text-right">
                  <SubmitButton variant="btn-blood">Abrir informe</SubmitButton>
                </div>
              </form>
            )}
          </Panel>

          <Panel title="Informes de misión" icon="tied-scroll">
            {reports.length === 0 && <Empty>Esta compañía aún no ha registrado misiones.</Empty>}
            <ul className="flex flex-col">
              {reports.map((rep) => (
                <li key={rep.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b-2 border-stone-light py-2 shadow-[0_1px_0_var(--line)] last:border-0 last:shadow-none">
                  <Link href={`/director/informes/${rep.id}`} className="min-w-0 font-heading">{rep.adventures?.title}</Link>
                  <span className="flex shrink-0 items-center gap-3">
                    <span className="text-sm text-muted">{fmtDate(rep.played_on, { day: "numeric", month: "short", year: "numeric" })}</span>
                    <ReportStatusBadge status={rep.status} />
                  </span>
                </li>
              ))}
            </ul>
          </Panel>

          {/* -------- Héroes -------- */}
          <Panel title="Héroes de la compañía" icon="horned-helm" id="heroes">
            {heroes.length === 0 && <Empty>Tus jugadores aún no han asignado héroes a la compañía.</Empty>}
            {/* Fila compacta por héroe: lo urgente (validar) a la vista; corregir o apartar, plegado. */}
            <div className="rows">
              {[...heroes]
                .sort((x, y) => Number(x.validated) - Number(y.validated))
                .map((hero) => (
                <div key={hero.id} id={`heroe-${hero.id}`} className="flex scroll-mt-32 gap-4">
                  <Portrait name={hero.name} url={hero.portrait_url} fallen={hero.status === "caido"} className="w-14 shrink-0 self-start" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link href={heroPublicPath(hero.slug)} className="font-heading text-lg">{hero.name}</Link>
                      <HeroStatusBadge status={hero.status} />
                      <ValidatedBadge validated={hero.validated} />
                    </div>
                    <p className="text-sm text-muted">
                      {heroIdentityLine({
                        game_system: hero.game_system,
                        class: hero.class,
                        ancestry: hero.ancestry,
                        extra: [`nv ${hero.level}`, hero.alignment],
                      })}{" "}
                      — jugador: {hero.owner?.display_name}
                    </p>
                    {!hero.validated && hero.status === "activo" && (
                      <form action={validateHero} className="mt-2">
                        <input type="hidden" name="hero_id" value={hero.id} />
                        <input type="hidden" name="back" value={path} />
                        <SubmitButton className="btn-sm"><Icon name="checked-shield" /> Validar hoja</SubmitButton>
                      </form>
                    )}
                    <details className="fold mt-1">
                      <summary className="fold__summary text-sm text-gold">Corregir nivel o estado · apartar</summary>
                      <form action={directorEditHero} className="mt-2 grid grid-cols-2 items-end gap-3 sm:grid-cols-[5rem_10rem_1fr_auto]">
                        <input type="hidden" name="hero_id" value={hero.id} />
                        <input type="hidden" name="back" value={path} />
                        <label className="field">
                          <span>Nivel</span>
                          <input className="input" type="number" min={0} name="level" defaultValue={hero.level} />
                        </label>
                        <label className="field">
                          <span>Estado</span>
                          <select className="input" name="status" defaultValue={hero.status}>
                            <option value="activo">En activo</option>
                            <option value="retirado">Retirado</option>
                            <option value="caido">Caído</option>
                          </select>
                        </label>
                        <label className="field col-span-2 sm:col-span-1">
                          <span>Causa de la muerte</span>
                          <input className="input" name="death_cause" defaultValue={hero.death_cause ?? ""} />
                        </label>
                        <SubmitButton variant="btn-ghost" className="col-span-2 sm:col-span-1">Corregir</SubmitButton>
                      </form>
                      <form action={unlinkHero} className="mt-3">
                        <input type="hidden" name="hero_id" value={hero.id} />
                        <input type="hidden" name="back" value={path} />
                        <ConfirmSubmitButton
                          variant="btn-ghost"
                          className="btn-sm"
                          message={`¿Apartar a ${hero.name} de la compañía? Volverá a su jugador como héroe errante.`}
                        >
                          Apartar de la compañía
                        </ConfirmSubmitButton>
                      </form>
                    </details>
                  </div>
                </div>
              ))}
            </div>
          </Panel>
        </div>

        <div className="flex flex-col gap-10">
          <Panel title="Código de invitación" icon="key">
            <p className="text-center socket mx-auto w-fit font-heading text-3xl tracking-[.2em] text-gold-bright">{group.group_invites?.code ?? "—"}</p>
            <p className="mt-2 text-center text-sm text-muted">
              Comparte el enlace: tus jugadores se registran (si no lo están) y llegan con el código ya puesto.
            </p>
            {group.group_invites?.code && (
              <div className="mt-3 flex justify-center">
                <ShareMenu
                  url={absoluteUrl(`/jugador?codigo=${encodeURIComponent(group.group_invites.code)}`)}
                  title={`Únete a ${group.name} en la Liga de Aventureros`}
                  text={`Únete a mi compañía «${group.name}» en la Liga de Aventureros. Código: ${group.group_invites.code}`}
                />
              </div>
            )}
            <form action={regenerateInvite} className="mt-4 text-center">
              <input type="hidden" name="group_id" value={id} />
              <SubmitButton variant="btn-ghost" className="btn-sm">Forjar nuevo código</SubmitButton>
            </form>
          </Panel>

          <Panel title="Ligas" icon="knight-banner" id="inscribir">
            <ul className="mb-5 flex flex-col gap-3">
              {entries.map((en) => (
                <li key={en.id} className="flex items-center justify-between gap-2">
                  {en.leagues && <Link href={`/ligas/${en.leagues.slug}`}>{en.leagues.name}</Link>}
                  <span className="flex items-center gap-2">
                    <EntryStatusBadge status={en.status} />
                    {en.status === "pendiente" && (
                      <form action={withdrawEntry}>
                        <input type="hidden" name="entry_id" value={en.id} />
                        <input type="hidden" name="group_id" value={id} />
                        <ConfirmSubmitButton
                          variant="btn-ghost"
                          className="btn-sm"
                          message={`¿Retirar la solicitud de inscripción en ${en.leagues?.name ?? "esta liga"}?`}
                          pendingText="…"
                        >
                          Retirar
                        </ConfirmSubmitButton>
                      </form>
                    )}
                  </span>
                </li>
              ))}
              {entries.length === 0 && <Empty>Sin inscripciones.</Empty>}
            </ul>
            {openLeagues.length > 0 && (
              <form action={enrollLeague} className="flex flex-col gap-3">
                <input type="hidden" name="group_id" value={id} />
                <label className="field">
                  <span>Inscribir en</span>
                  <select
                    className="input"
                    name="league_id"
                    required
                    defaultValue={openLeagues.find((lg) => lg.slug === sp.liga)?.id}
                    autoFocus={!!sp.liga}
                  >
                    {openLeagues.map((lg) => (
                      <option key={lg.id} value={lg.id}>{lg.name}</option>
                    ))}
                  </select>
                </label>
                <SubmitButton>Solicitar inscripción</SubmitButton>
              </form>
            )}
          </Panel>

          <Panel title="Miembros" icon="three-friends">
            {members.length === 0 && <Empty>Nadie se ha unido todavía.</Empty>}
            <ul className="flex flex-col gap-2">
              {members.map((mem) => (
                <li key={mem.player_id} className="flex items-center justify-between gap-2">
                  <span>✦ {mem.profiles?.display_name}</span>
                  <form action={removeMember}>
                    <input type="hidden" name="group_id" value={id} />
                    <input type="hidden" name="player_id" value={mem.player_id} />
                    <ConfirmSubmitButton
                      variant="btn-ghost"
                      className="btn-sm"
                      message={`¿Expulsar a ${mem.profiles?.display_name ?? "este jugador"} de la compañía?`}
                      pendingText="…"
                    >
                      Expulsar
                    </ConfirmSubmitButton>
                  </form>
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="Reclutar jugadores" icon="three-friends">
            {openRecruitment.length > 0 && (
              <ul className="mb-5 flex flex-col gap-2">
                {openRecruitment.map((post) => (
                  <li key={post.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <Link href="/mesas?tab=recluta" className="font-heading text-gold-bright">
                      {post.title}
                    </Link>
                    <form action={closePost}>
                      <input type="hidden" name="post_id" value={post.id} />
                      <input type="hidden" name="back" value={path} />
                      <SubmitButton variant="btn-ghost" className="btn-sm" pendingText="…">
                        Cerrar
                      </SubmitButton>
                    </form>
                  </li>
                ))}
              </ul>
            )}
            <form action={createPost} className="flex flex-col gap-4">
              <input type="hidden" name="kind" value="company_seeking_players" />
              <input type="hidden" name="group_id" value={id} />
              <input type="hidden" name="back" value={path} />
              <label className="field">
                <span>Título del cartel</span>
                <input className="input" name="title" required maxLength={120} placeholder="Buscamos 2 héroes para la liga de primavera" />
              </label>
              <label className="field">
                <span>Modalidad</span>
                <select className="input" name="modality" defaultValue={group.is_online ? "online" : "ambas"}>
                  <option value="online">Online</option>
                  <option value="presencial">Presencial</option>
                  <option value="ambas">Online o presencial</option>
                </select>
              </label>
              <div className="grid gap-4 sm:grid-cols-3">
                <label className="field">
                  <span>Región</span>
                  <input className="input" name="region" defaultValue={group.region ?? ""} />
                </label>
                <label className="field">
                  <span>Provincia</span>
                  <input className="input" name="province" defaultValue={group.province ?? ""} />
                </label>
                <label className="field">
                  <span>Ciudad</span>
                  <input className="input" name="city" defaultValue={group.city ?? ""} />
                </label>
              </div>
              <label className="field">
                <span>Plazas (opcional)</span>
                <input className="input" type="number" name="slots_needed" min={1} max={20} />
              </label>
              <label className="field">
                <span>Detalle</span>
                <textarea className="input" name="body" rows={3} placeholder="Horarios, tono de mesa, experiencia deseada…" />
              </label>
              <label className="field">
                <span>Contacto</span>
                <input className="input" name="contact_note" placeholder="Telegram, Discord, email…" />
              </label>
              <label className="field">
                <span>Válido hasta (opcional)</span>
                <input className="input" type="date" name="expires_on" />
              </label>
              <SubmitButton pendingText="Publicando…">Colgar en el tablón</SubmitButton>
            </form>
          </Panel>

          <Panel title="Estandarte" icon="black-flag">
            <form action={updateGroup} className="flex flex-col gap-4">
              <input type="hidden" name="group_id" value={id} />
              <label className="field"><span>Nombre</span><input className="input" name="name" defaultValue={group.name} required /></label>
              <label className="field"><span>Lema</span><input className="input" name="motto" defaultValue={group.motto ?? ""} /></label>
              <label className="field"><span>Emblema (URL)</span><input className="input" type="url" name="emblem_url" defaultValue={group.emblem_url ?? ""} /></label>
              <MesaOnlineLocationFields
                defaultOnline={!!group.is_online}
                region={group.region ?? ""}
                province={group.province ?? ""}
                city={group.city ?? ""}
                labels={{ region: "Región", province: "Provincia", city: "Ciudad" }}
              />
              <label className="field"><span>Historia</span><textarea className="input" name="description" rows={4} defaultValue={group.description ?? ""} /></label>
              <SubmitButton variant="btn-ghost">Guardar</SubmitButton>
            </form>
          </Panel>
        </div>
      </div>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { cachedPublic, publicClient } from "@/lib/public-cache";
import type { EntryStatus, Group, GroupStats, Hero, MissionReport } from "@/lib/types";
import { Empty, EntryStatusBadge, Panel, Portrait } from "@/components/ui";
import { IconSlot } from "@/components/Icon";
import { RichText } from "@/components/RichText";
import { directorPersonName, fmtDate, fmtNum } from "@/lib/format";
import { ShareMenu } from "@/components/ShareMenu";
import { FollowGroupForm } from "@/components/SocialForms";
import { getViewer } from "@/lib/auth";
import { absoluteUrl } from "@/lib/site";
import { socialMetadata } from "@/lib/og-meta";
import { shareGroup } from "@/lib/share-copy";
import { gestaPublicPath, groupPublicPath, heroPublicPath, resolvePublicSlug } from "@/lib/slugs";
import { SystemSeal } from "@/components/SystemSeal";
import { resolveGameSystem } from "@/lib/rules";

/** Datos públicos de la compañía (caché compartida; metadatos y página). */
const getGroupPage = cachedPublic("group-page", async (param: string) => {
  const supabase = publicClient();
  const { row, redirectToSlug } = await resolvePublicSlug(supabase, "groups", param);
  const empty = {
    row,
    redirectToSlug,
    group: null as (Group & { profiles: { display_name: string } | null }) | null,
    h: null as unknown[] | null,
    m: null as unknown[] | null,
    e: null as unknown[] | null,
    s: null as unknown[] | null,
    r: null as unknown[] | null,
  };
  if (!row || redirectToSlug) return empty;
  const id = row.id as string;
  const [g, h, m, e, s, r] = await Promise.all([
    supabase.from("groups").select("*, profiles!groups_director_id_fkey(display_name)").eq("id", id).maybeSingle(),
    supabase.from("heroes").select("*").eq("group_id", id).order("status").order("level", { ascending: false }),
    supabase.from("group_members").select("profiles(id, display_name)").eq("group_id", id),
    supabase.from("league_entries").select("status, leagues(id, name, slug, game_system)").eq("group_id", id),
    supabase.from("group_league_stats").select("*").eq("group_id", id),
    supabase
      .from("mission_reports")
      .select("*, adventures(title)")
      .eq("group_id", id)
      .eq("status", "validado")
      .order("played_on", { ascending: false })
      .limit(10),
  ]);
  return {
    ...empty,
    group: (g.data as typeof empty.group) ?? null,
    h: h.data,
    m: m.data,
    e: e.data,
    s: s.data,
    r: r.data,
  };
});

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id: param } = await params;
  const { row } = await getGroupPage(param);
  if (!row) return { title: "Compañía" };
  const data = row as unknown as Group;
  return socialMetadata({
    title: data.name,
    description: data.motto || `Compañía de La Marca del Este`,
    path: groupPublicPath(data.slug),
    imagePath: `/og/card?type=group&id=${encodeURIComponent(data.id)}`,
  });
}

export default async function GroupPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: param } = await params;
  const [page, { profile, supabase }] = await Promise.all([getGroupPage(param), getViewer()]);
  const { row, redirectToSlug, group: data, h, m, e, s, r } = page;
  if (!row) notFound();
  if (redirectToSlug) permanentRedirect(groupPublicPath(redirectToSlug));
  if (!data) notFound();
  const group = data;
  const id = group.id;
  const publicPath = groupPublicPath(group.slug);
  const groupPlace = [group.city, group.province, group.region].filter(Boolean).join(" · ") || null;
  const groupShare = shareGroup({
    name: group.name,
    motto: group.motto,
    place: groupPlace,
    directorName: group.profiles?.display_name,
  });

  const followRes = profile
    ? await supabase.from("group_follows").select("id").eq("user_id", profile.id).eq("group_id", id).maybeSingle()
    : { data: null };
  const following = !!followRes.data;
  const members = ((m ?? []) as unknown as { profiles: { id: string; display_name: string } | null }[]).map((x) => x.profiles).filter(Boolean);
  const isMember = !!profile && (group.director_id === profile.id || members.some((mb) => mb?.id === profile.id));
  const { data: openPost } = isMember
    ? { data: null }
    : await supabase
        .from("recruitment_posts")
        .select("id, title")
        .eq("group_id", id)
        .eq("kind", "company_seeking_players")
        .eq("status", "abierto")
        .limit(1)
        .maybeSingle();
  const heroes = (h ?? []) as Hero[];
  const entries = (e ?? []) as unknown as {
    status: EntryStatus;
    leagues: { id: string; name: string; slug: string; game_system: string | null } | null;
  }[];
  const stats = (s ?? []) as GroupStats[];
  const reports = (r ?? []) as (MissionReport & { adventures: { title: string } | null })[];
  const statsByLeague = new Map(stats.map((x) => [x.league_id, x]));
  const systems = [
    ...new Set(
      entries
        .filter((x) => x.status === "aprobada" && x.leagues?.game_system)
        .map((x) => resolveGameSystem(x.leagues!.game_system)),
    ),
  ];

  return (
    <div className="page-shell mx-auto max-w-6xl px-4 py-6">
      <header className="mb-5 flex flex-col items-center gap-3 text-center">
        {group.emblem_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={group.emblem_url} alt="" className="icon-slot h-16 w-16 object-cover" />
        ) : (
          <IconSlot name="swords-emblem" size={64} />
        )}
        <h1 className="title-tool text-3xl sm:text-4xl md:text-5xl">{group.name}</h1>
        {group.motto && <p className="subtitle-flavor text-xl">«{group.motto}»</p>}
        {systems.length > 0 && (
          <div className="mt-2 flex flex-wrap items-center justify-center gap-4">
            {systems.map((sys) => (
              <SystemSeal key={sys} system={sys} size="md" short />
            ))}
          </div>
        )}
        <p className="text-sm text-muted">
          Dirigida por <span className="text-gold">{directorPersonName(group.profiles?.display_name)}</span> · fundada el {fmtDate(group.created_at)}
          {group.is_online ? " · Online" : ""}
          {[group.city, group.province, group.region].filter(Boolean).length
            ? ` · ${[group.city, group.province, group.region].filter(Boolean).join(" · ")}`
            : ""}
        </p>
        <div className="mt-2 flex flex-wrap justify-center gap-3">
          <ShareMenu
            url={absoluteUrl(publicPath)}
            title={groupShare.title}
            text={groupShare.text}
            textX={groupShare.textX}
            cardType="group"
            cardId={id}
          />
          {profile && <FollowGroupForm groupId={id} path={publicPath} following={following} />}
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          {!isMember && (
            <Panel title="Unirse a esta compañía" icon="key">
              {openPost && (
                <p className="mb-3">
                  <span className="badge badge-venom">Busca jugadores</span>{" "}
                  <Link href="/mesas?tab=recluta">Ver su anuncio</Link>
                </p>
              )}
              <ol className="steps-list">
                <li>Pide el código de invitación a {directorPersonName(group.profiles?.display_name)}, quien dirige la compañía.</li>
                <li>
                  {profile ? "Introdúcelo" : "Crea tu cuenta gratis e introdúcelo"} en <strong>Mis héroes → Mis compañías</strong>.
                </li>
              </ol>
              <p className="mt-4">
                <Link
                  href={profile ? "/jugador#unirse" : `/registro?next=${encodeURIComponent("/jugador#unirse")}`}
                  className="btn btn-sm"
                >
                  {profile ? "Tengo el código" : "Crear cuenta"}
                </Link>
              </p>
            </Panel>
          )}

          {group.description && (
            <article className="parchment"><RichText text={group.description} dropCap /></article>
          )}

          <Panel title="Héroes" icon="visored-helm">
            {heroes.length === 0 && <Empty>Ningún héroe milita aún en esta compañía.</Empty>}
            <div className="grid grid-cols-3 gap-4 sm:grid-cols-4 md:grid-cols-6">
              {heroes.map((hero) => {
                const tone = hero.status === "caido" ? "t-red" : hero.status === "retirado" ? "t-grey" : "t-white";
                const hp = hero.status === "caido" ? "hp-dead" : hero.status === "retirado" ? "hp-retired" : "hp-ok";
                return (
                  <Link key={hero.id} href={heroPublicPath(hero.slug)} className="card-link text-center" title={`${hero.name} · ${[hero.ancestry, hero.class].filter(Boolean).join(" ")}`}>
                    <Portrait name={hero.name} url={hero.portrait_url} fallen={hero.status === "caido"} />
                    <div className={`hp-bar ${hp}`}><span style={{ width: "100%" }} /></div>
                    <p className={`mt-1 line-clamp-2 font-semibold leading-tight ${tone}`} title={hero.name}>{hero.name}</p>
                    <p className="text-xs text-muted">{hero.class ?? "—"} · nv {hero.level}</p>
                  </Link>
                );
              })}
            </div>
          </Panel>

          <Panel title="Últimas misiones" icon="sword-brandish">
            {reports.length === 0 && <Empty>La compañía aún no tiene gestas validadas.</Empty>}
            <ul className="flex flex-col gap-4">
              {reports.map((rep) => (
                <li key={rep.id} className="border-b border-stone-light pb-3 last:border-0">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <Link href={gestaPublicPath(rep.slug)} className="font-heading text-gold-bright">
                      {rep.adventures?.title}
                    </Link>
                    <span className="shrink-0 text-sm text-muted">{fmtDate(rep.played_on)}</span>
                  </div>
                  {rep.summary && <p className="subtitle-flavor mt-1 line-clamp-3">{rep.summary}</p>}
                </li>
              ))}
            </ul>
          </Panel>
        </div>

        <div className="flex flex-col gap-6">
          <Panel title="Ligas" icon="knight-banner">
            {entries.length === 0 && <Empty>Sin inscripciones.</Empty>}
            <ul className="flex flex-col gap-4">
              {entries.map((en, i) => {
                const st = en.leagues ? statsByLeague.get(en.leagues.id) : undefined;
                return (
                  <li key={i}>
                    <div className="flex items-center justify-between gap-2">
                      {en.leagues && <Link href={`/ligas/${en.leagues.slug}`}>{en.leagues.name}</Link>}
                      <EntryStatusBadge status={en.status} />
                    </div>
                    {st && en.status === "aprobada" && (
                      <p className="mt-1 text-sm text-muted">
                        {fmtNum(st.missions)} misiones · <span className="points">{fmtNum(st.points, 1)} pts</span>
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          </Panel>
          <Panel title="Miembros" icon="three-friends">
            {members.length === 0 && <Empty>Sin miembros.</Empty>}
            <ul className="flex flex-col gap-1">
              {members.map((p) => p && <li key={p.id}>✦ {p.display_name}</li>)}
            </ul>
          </Panel>
        </div>
      </div>
    </div>
  );
}

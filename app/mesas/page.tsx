import type { Metadata } from "next";
import { socialMetadata } from "@/lib/og-meta";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getViewer } from "@/lib/auth";
import type { Group, RecruitmentKind, RecruitmentModality, RecruitmentPost } from "@/lib/types";
import { Empty, Flash, PageHeading, PageShell, Panel } from "@/components/ui";
import { ShareMenu } from "@/components/ShareMenu";
import { SubmitButton } from "@/components/SubmitButton";
import { absoluteUrl } from "@/lib/site";
import { fmtDate } from "@/lib/format";
import { shareRecruitment } from "@/lib/share-copy";
import { closePost } from "@/app/reclutamiento/actions";
import { groupPublicPath } from "@/lib/slugs";

export const metadata: Metadata = socialMetadata({
  title: "Mesas y compañías",
  description:
    "Encuentra una compañía de juego cerca de ti o busca jugadores para tu mesa en la Liga de Aventureros.",
  path: "/mesas",
});

type MesaTab = "directorio" | "recluta";

type DirGroup = Group & { profiles: { display_name: string } | null };

type PostRow = RecruitmentPost & {
  profiles: { display_name: string } | null;
  groups: { id: string; slug: string; name: string } | null;
};

const kindLabel: Record<RecruitmentKind, string> = {
  company_seeking_players: "Mesa busca jugadores",
  player_seeking_table: "Jugador busca mesa",
};

const modalityLabel: Record<RecruitmentModality, string> = {
  online: "Online",
  presencial: "Presencial",
  ambas: "Online o presencial",
};

function placeLabelGroup(g: Group) {
  if (g.is_online) {
    const geo = [g.city, g.province, g.region].filter(Boolean).join(" · ");
    return geo ? `Online · ${geo}` : "Online";
  }
  return [g.city, g.province, g.region].filter(Boolean).join(" · ") || "Sin región";
}

function placeLabelPost(p: RecruitmentPost) {
  const geo = [p.city, p.province, p.region].filter(Boolean).join(" · ");
  return geo || null;
}

function parseTab(raw: string | undefined): MesaTab {
  return raw === "recluta" ? "recluta" : "directorio";
}

export default async function MesasPage({
  searchParams,
}: {
  searchParams: Promise<{
    tab?: string;
    region?: string;
    q?: string;
    online?: string;
    kind?: string;
    modality?: string;
    ok?: string;
    err?: string;
    p?: string;
  }>;
}) {
  const sp = await searchParams;
  const tab = parseTab(sp.tab);
  const supabase = await createClient();
  const { profile } = await getViewer();

  const tabNav = (
    <nav className="quiet-tabs" aria-label="Mesas">
      <Link
        href="/mesas?tab=directorio"
        scroll={false}
        className={`quiet-tab ${tab === "directorio" ? "is-active" : ""}`}
        aria-current={tab === "directorio" ? "page" : undefined}
      >
        Directorio
      </Link>
      <Link
        href="/mesas?tab=recluta"
        scroll={false}
        className={`quiet-tab ${tab === "recluta" ? "is-active" : ""}`}
        aria-current={tab === "recluta" ? "page" : undefined}
      >
        Tablón de reclutamiento
      </Link>
    </nav>
  );

  if (tab === "directorio") {
    const onlineOnly = sp.online === "1";
    const [{ data: regionRows }, filtered] = await Promise.all([
      supabase.from("groups").select("region").not("region", "is", null),
      (() => {
        let q = supabase.from("groups").select("*, profiles!groups_director_id_fkey(display_name)").order("name");
        if (sp.region) q = q.ilike("region", `%${sp.region.replace(/[%_]/g, "")}%`);
        if (sp.q) q = q.ilike("name", `%${sp.q.replace(/[%_]/g, "")}%`);
        if (onlineOnly) q = q.eq("is_online", true);
        return q;
      })(),
    ]);
    const groups = (filtered.data ?? []) as DirGroup[];
    const regions = [...new Set((regionRows ?? []).map((r) => r.region).filter(Boolean) as string[])].sort();

    return (
      <PageShell width="list">
        <PageHeading
          title="Mesas"
          subtitle="Directorio de compañías y tablón de reclutamiento: encuentra mesa, jugadores o presenta la tuya."
          icon="swords-emblem"
        >
          {tabNav}
        </PageHeading>

        <form className="mb-8 grid gap-3 sm:grid-cols-[1fr_12rem_10rem_auto]" action="/mesas" method="get">
          <input type="hidden" name="tab" value="directorio" />
          <label className="field">
            <span>Buscar por nombre</span>
            <input className="input" name="q" defaultValue={sp.q ?? ""} />
          </label>
          <label className="field">
            <span>Región</span>
            <select className="input" name="region" defaultValue={sp.region ?? ""}>
              <option value="">Todas</option>
              {regions.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Modalidad</span>
            <select className="input" name="online" defaultValue={onlineOnly ? "1" : ""}>
              <option value="">Todas</option>
              <option value="1">Solo online</option>
            </select>
          </label>
          <button type="submit" className="btn self-end">
            Filtrar
          </button>
        </form>

        <Panel>
          {groups.length === 0 && <Empty>No hay compañías que coincidan.</Empty>}
          <ul className="rows">
            {groups.map((g) => (
              <li key={g.id} className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <Link href={groupPublicPath(g.slug)} className="font-heading text-lg">
                    {g.name}
                  </Link>
                  {g.is_online && <span className="badge badge-mana ml-2">Online</span>}
                  {g.motto && <p className="subtitle-flavor text-sm">«{g.motto}»</p>}
                  <p className="text-sm text-muted">
                    {placeLabelGroup(g)}
                    {" · "}
                    {g.profiles?.display_name ?? "—"}
                  </p>
                </div>
                <Link href={groupPublicPath(g.slug)} className="btn btn-ghost btn-sm">
                  Ver ficha
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      </PageShell>
    );
  }

  const today = new Date().toISOString().slice(0, 10);
  let postsQuery = supabase
    .from("recruitment_posts")
    .select("*, profiles(display_name), groups(id, slug, name)")
    .eq("status", "abierto")
    .or(`expires_on.is.null,expires_on.gte.${today}`)
    .order("created_at", { ascending: false });

  const kind = sp.kind as RecruitmentKind | undefined;
  if (kind === "company_seeking_players" || kind === "player_seeking_table") {
    postsQuery = postsQuery.eq("kind", kind);
  }
  const modality = sp.modality as RecruitmentModality | undefined;
  if (modality === "online" || modality === "presencial" || modality === "ambas") {
    postsQuery = postsQuery.eq("modality", modality);
  }
  if (sp.region) {
    const region = sp.region.replace(/[%_]/g, "");
    if (region) postsQuery = postsQuery.ilike("region", `%${region}%`);
  }

  const [{ data }, { data: regionRows }] = await Promise.all([
    postsQuery,
    supabase.from("recruitment_posts").select("region").eq("status", "abierto").not("region", "is", null),
  ]);
  const posts = (data ?? []) as PostRow[];
  const regions = [...new Set((regionRows ?? []).map((r) => r.region).filter(Boolean) as string[])].sort();

  const baseQs = new URLSearchParams({ tab: "recluta" });
  if (kind) baseQs.set("kind", kind);
  if (modality) baseQs.set("modality", modality);
  if (sp.region) baseQs.set("region", sp.region);
  const backPath = `/mesas?${baseQs}`;

  return (
    <PageShell width="list">
      <PageHeading
        icon="swords-emblem"
        title="Mesas"
        subtitle="Directorio de compañías y tablón de reclutamiento: carteles de mesas que buscan jugadores y aventureros que buscan mesa."
      >
        {tabNav}
      </PageHeading>
      <Flash ok={sp.ok} err={sp.err} />

      <p className="subtitle-flavor mb-6 text-center">
        {profile ? (
          <>
            Para colgar tu cartel, ve a{" "}
            <Link href="/jugador" className="text-gold">
              Mis héroes
            </Link>{" "}
            (busco mesa)
            {profile.role === "director" || profile.role === "admin" ? (
              <>
                {" "}
                o publica desde la{" "}
                <Link href="/director" className="text-gold">
                  Mesa del Director
                </Link>{" "}
                si tu Compañía busca jugadores
              </>
            ) : null}
            .
          </>
        ) : (
          <>
            <Link href="/registro" className="text-gold">
              Regístrate
            </Link>{" "}
            o{" "}
            <Link href="/login?next=%2Fmesas%3Ftab%3Drecluta" className="text-gold">
              entra
            </Link>{" "}
            para publicar tu cartel.
          </>
        )}
      </p>

      <form className="mb-8 grid gap-3 sm:grid-cols-[1fr_1fr_12rem_auto]" action="/mesas" method="get">
        <input type="hidden" name="tab" value="recluta" />
        <label className="field">
          <span>Tipo</span>
          <select className="input" name="kind" defaultValue={kind ?? ""}>
            <option value="">Todos</option>
            <option value="company_seeking_players">Mesas buscando jugadores</option>
            <option value="player_seeking_table">Jugadores buscando mesa</option>
          </select>
        </label>
        <label className="field">
          <span>Modalidad</span>
          <select className="input" name="modality" defaultValue={modality ?? ""}>
            <option value="">Todas</option>
            <option value="online">Online</option>
            <option value="presencial">Presencial</option>
            <option value="ambas">Online o presencial</option>
          </select>
        </label>
        <label className="field">
          <span>Región</span>
          <select className="input" name="region" defaultValue={sp.region ?? ""}>
            <option value="">Todas</option>
            {regions.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="btn self-end">
          Filtrar
        </button>
      </form>

      <Panel>
        {posts.length === 0 && (
          <Empty>
            No hay carteles que coincidan con estos filtros. Prueba «Todas» en tipo y modalidad, o vuelve en unos días.
          </Empty>
        )}
        <ul className="flex flex-col gap-4">
          {posts.map((post) => {
            const share = shareRecruitment({
              title: post.title,
              kind: post.kind,
              modality: modalityLabel[post.modality],
              region: placeLabelPost(post),
              slots: post.slots_needed,
            });
            const highlight = sp.p === post.id;
            const canClose = profile && (profile.id === post.author_id || profile.role === "admin");
            const shareQs = new URLSearchParams(baseQs);
            shareQs.set("p", post.id);

            return (
              <li
                key={post.id}
                id={post.id}
                className={`border-b border-gold/20 pb-8 last:border-0 last:pb-0 ${highlight ? "border-2 border-gold px-3 pt-3" : ""}`}
              >
                <p className="label mb-1">{kindLabel[post.kind]}</p>
                <h2 className="font-heading text-xl text-gold-bright">{post.title}</h2>
                <p className="mt-1 text-sm text-muted">
                  {modalityLabel[post.modality]}
                  {placeLabelPost(post) ? ` · ${placeLabelPost(post)}` : ""}
                  {post.slots_needed ? ` · ${post.slots_needed} plaza${post.slots_needed === 1 ? "" : "s"}` : ""}
                  {" · "}
                  {fmtDate(post.created_at)}
                </p>
                {post.groups && (
                  <p className="mt-1 text-sm">
                    Compañía{" "}
                    <Link href={groupPublicPath(post.groups.slug)} className="text-gold">
                      {post.groups.name}
                    </Link>
                  </p>
                )}
                <p className="mt-1 text-sm text-muted">
                  Por {post.profiles?.display_name ?? "aventurero"}
                  {post.expires_on ? ` · vigente hasta ${fmtDate(post.expires_on)}` : ""}
                </p>
                {post.body && <p className="subtitle-flavor mt-3 whitespace-pre-wrap">{post.body}</p>}
                {post.contact_note && (
                  <p className="mt-3 text-sm">
                    <span className="text-gold">Contacto:</span> {post.contact_note}
                  </p>
                )}
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <ShareMenu
                    url={absoluteUrl(`/mesas?${shareQs}`)}
                    title={post.title}
                    text={share.text}
                    textX={share.textX}
                    cardType="recruit"
                    cardId={post.id}
                  />
                  {canClose && (
                    <form action={closePost}>
                      <input type="hidden" name="post_id" value={post.id} />
                      <input type="hidden" name="back" value={backPath} />
                      <SubmitButton variant="btn-ghost" className="btn-sm" pendingText="…">
                        Dar por cubierto
                      </SubmitButton>
                    </form>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </Panel>
    </PageShell>
  );
}
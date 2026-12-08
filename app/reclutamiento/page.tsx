import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getViewer } from "@/lib/auth";
import type { RecruitmentKind, RecruitmentModality, RecruitmentPost } from "@/lib/types";
import { Empty, Flash, PageHeading, Panel } from "@/components/ui";
import { ShareButtons } from "@/components/ShareButtons";
import { SubmitButton } from "@/components/SubmitButton";
import { absoluteUrl } from "@/lib/site";
import { fmtDate } from "@/lib/format";
import { shareRecruitment } from "@/lib/share-copy";
import { closePost } from "./actions";

export const metadata: Metadata = { title: "Tablón de reclutamiento" };

type PostRow = RecruitmentPost & {
  profiles: { display_name: string } | null;
  groups: { id: string; name: string } | null;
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

function placeLabel(p: RecruitmentPost) {
  const geo = [p.city, p.province, p.region].filter(Boolean).join(" · ");
  return geo || null;
}

export default async function ReclutamientoPage({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string; modality?: string; region?: string; ok?: string; err?: string; p?: string }>;
}) {
  const sp = await searchParams;
  const supabase = await createClient();
  const { profile } = await getViewer();

  const today = new Date().toISOString().slice(0, 10);
  let q = supabase
    .from("recruitment_posts")
    .select("*, profiles(display_name), groups(id, name)")
    .eq("status", "abierto")
    .or(`expires_on.is.null,expires_on.gte.${today}`)
    .order("created_at", { ascending: false });

  const kind = sp.kind as RecruitmentKind | undefined;
  if (kind === "company_seeking_players" || kind === "player_seeking_table") {
    q = q.eq("kind", kind);
  }
  const modality = sp.modality as RecruitmentModality | undefined;
  if (modality === "online" || modality === "presencial" || modality === "ambas") {
    q = q.eq("modality", modality);
  }
  if (sp.region) {
    const region = sp.region.replace(/[%_]/g, "");
    if (region) q = q.ilike("region", `%${region}%`);
  }

  const { data } = await q;
  const posts = (data ?? []) as PostRow[];

  const { data: regionRows } = await supabase
    .from("recruitment_posts")
    .select("region")
    .eq("status", "abierto")
    .not("region", "is", null);
  const regions = [...new Set((regionRows ?? []).map((r) => r.region).filter(Boolean) as string[])].sort();

  const baseQs = new URLSearchParams();
  if (kind) baseQs.set("kind", kind);
  if (modality) baseQs.set("modality", modality);
  if (sp.region) baseQs.set("region", sp.region);

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <PageHeading
        icon="three-friends"
        title="Tablón de reclutamiento"
        subtitle="Carteles de Compañías que buscan jugadores y de aventureros que buscan mesa."
      />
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
            <Link href="/login?next=%2Freclutamiento" className="text-gold">
              entra
            </Link>{" "}
            para publicar tu cartel.
          </>
        )}
      </p>

      <form className="mb-8 grid gap-3 sm:grid-cols-[1fr_1fr_12rem_auto]" action="/reclutamiento" method="get">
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
          <Empty>No hay carteles que coincidan con estos filtros. Prueba «Todas» en tipo y modalidad, o vuelve en unos días.</Empty>
        )}
        <ul className="flex flex-col gap-8">
          {posts.map((post) => {
            const share = shareRecruitment({
              title: post.title,
              kind: post.kind,
              modality: modalityLabel[post.modality],
              region: placeLabel(post),
              slots: post.slots_needed,
            });
            const highlight = sp.p === post.id;
            const canClose = profile && (profile.id === post.author_id || profile.role === "admin");

            return (
              <li
                key={post.id}
                id={post.id}
                className={`border-b border-gold/20 pb-8 last:border-0 last:pb-0 ${highlight ? "rounded-lg ring-1 ring-gold/40" : ""}`}
              >
                <p className="label mb-1">{kindLabel[post.kind]}</p>
                <h2 className="font-heading text-xl text-gold-bright">{post.title}</h2>
                <p className="mt-1 text-sm text-muted">
                  {modalityLabel[post.modality]}
                  {placeLabel(post) ? ` · ${placeLabel(post)}` : ""}
                  {post.slots_needed ? ` · ${post.slots_needed} plaza${post.slots_needed === 1 ? "" : "s"}` : ""}
                  {" · "}
                  {fmtDate(post.created_at)}
                </p>
                {post.groups && (
                  <p className="mt-1 text-sm">
                    Compañía{" "}
                    <Link href={`/grupos/${post.groups.id}`} className="text-gold">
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
                  <ShareButtons
                    url={absoluteUrl(`/reclutamiento?${baseQs.toString() ? `${baseQs}&` : ""}p=${post.id}`)}
                    title={post.title}
                    text={share.text}
                    textX={share.textX}
                  />
                  {canClose && (
                    <form action={closePost}>
                      <input type="hidden" name="post_id" value={post.id} />
                      <input type="hidden" name="back" value={`/reclutamiento${baseQs.toString() ? `?${baseQs}` : ""}`} />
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
    </div>
  );
}
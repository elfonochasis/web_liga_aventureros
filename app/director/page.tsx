import type { Metadata } from "next";
import { Icon } from "@/components/Icon";
import Link from "next/link";
import { QuestPath } from "@/components/QuestPath";
import { requireRole } from "@/lib/auth";
import type { Adventure, AdventureAssignment, Group, Hero, MissionReport } from "@/lib/types";
import { Empty, Flash, PageHeading, PageShell, Panel, Portrait, ReportStatusBadge } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { MesaOnlineLocationFields } from "@/components/MesaOnlineLocationFields";
import { createGroup, openAdventurePdf, updateAssignmentStatus, validateHero } from "./actions";
import { WorldMapLazy as WorldMap } from "@/components/WorldMapLazy";
import { fmtDate } from "@/lib/format";
import { heroIdentityLine } from "@/lib/heroes/fields";
import { heroPublicPath } from "@/lib/slugs";

export const metadata: Metadata = { title: "Dirección de juego" };

type MissionRow = AdventureAssignment & {
  adventures: (Adventure & { leagues?: { name: string } | null }) | null;
  adventure_variants: {
    name: string;
    briefing: string | null;
    rewards: unknown;
    rewards_notes: string | null;
    director_notes: string | null;
    pdf_path: string | null;
    pdf_url: string | null;
  } | null;
  groups: { name: string } | null;
};

export default async function DirectorPage({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const sp = await searchParams;
  const { supabase, user } = await requireRole(["director"], "/director");

  const { data: g } = await supabase.from("groups").select("*, group_members(count), group_invites(code)").eq("director_id", user.id).order("name");
  const groups = (g ?? []) as (Group & { group_members: { count: number }[]; group_invites: { code: string } | null })[];
  const ids = groups.map((x) => x.id);

  const [{ data: ph }, { data: pr }, { data: missions }, { data: entryRows }] = ids.length
    ? await Promise.all([
        supabase.from("heroes").select("*, owner:profiles!heroes_owner_id_fkey(display_name), groups(name)").in("group_id", ids).eq("validated", false).neq("status", "caido"),
        supabase.from("mission_reports").select("*, adventures(title), groups(name)").in("group_id", ids).eq("status", "pendiente").order("played_on", { ascending: false }),
        supabase
          .from("adventure_assignments")
          .select("*, adventures(*, leagues(name)), adventure_variants(*), groups(name)")
          .in("group_id", ids)
          .in("status", ["enviada", "aceptada", "jugada"])
          .order("assigned_at", { ascending: false }),
        supabase.from("league_entries").select("status").in("group_id", ids).neq("status", "rechazada").limit(5),
      ])
    : [{ data: [] }, { data: [] }, { data: [] }, { data: [] }];
  const entriesAny = (entryRows ?? []) as { status: string }[];
  const firstGroup = groups[0];
  const hasMembers = groups.some((x) => (x.group_members?.[0]?.count ?? 0) > 0);
  const pendingHeroes = (ph ?? []) as (Hero & { owner: { display_name: string } | null; groups: { name: string } | null })[];
  const pendingReports = (pr ?? []) as (MissionReport & { adventures: { title: string } | null; groups: { name: string } | null })[];
  const inbox = (missions ?? []) as MissionRow[];

  return (
    <PageShell width="board">
      <PageHeading
        icon="rolling-dices"
        title="Mesa del Director"
        subtitle="Funda tu Compañía, valida Héroes, acepta Aventuras del Consejo y envía el Informe cuando hayáis jugado la mesa."
        helpKey="director"
      />
      <Flash ok={sp.ok} err={sp.err} />

      <QuestPath
        title="Pon en marcha tu mesa"
        steps={[
          {
            title: "Funda tu compañía",
            hint: firstGroup ? `${firstGroup.name} ya ondea su estandarte.` : "Nombre, lema y dónde jugáis. Un minuto.",
            icon: "black-flag",
            done: groups.length > 0,
            href: "#fundar",
            cta: "Fundar compañía",
          },
          {
            title: "Invita a tus jugadores",
            hint: hasMembers
              ? "Ya tienes jugadores en la compañía."
              : "Comparte el enlace de invitación: llegan con el código puesto.",
            icon: "three-friends",
            done: hasMembers,
            href: firstGroup ? `/director/grupos/${firstGroup.id}` : undefined,
            cta: "Compartir invitación",
          },
          {
            title: "Inscríbete en una liga",
            hint: entriesAny.length
              ? entriesAny.some((x) => x.status === "aprobada")
                ? "Tu compañía compite en una liga."
                : "Inscripción enviada: el Consejo la revisará."
              : "Elige una liga abierta y solicita la inscripción.",
            icon: "knight-banner",
            done: entriesAny.length > 0,
            href: firstGroup ? `/director/grupos/${firstGroup.id}#inscribir` : "/ligas",
            cta: "Inscribir compañía",
          },
          {
            title: "Valida héroes y juega",
            hint: "Revisa las fichas pendientes, acepta la misión y envía el informe tras la partida.",
            icon: "wax-seal",
            done: entriesAny.some((x) => x.status === "aprobada") && pendingHeroes.length === 0,
            href: pendingHeroes.length ? "#validar" : undefined,
            cta: "Validar héroes",
          },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <Panel title="Misiones recibidas" icon="treasure-map">
            {inbox.length === 0 && (
              <Empty>
                No tienes Aventuras pendientes. Cuando tu Compañía esté inscrita en una Liga, el Gran Maestre enviará misiones a esta bandeja.
              </Empty>
            )}
            {inbox.some((m) => m.adventures?.map_x != null && m.adventures?.map_y != null) && (
              <div className="mb-6">
                <WorldMap
                  height={260}
                  pins={inbox
                    .filter((m) => m.adventures?.map_x != null && m.adventures?.map_y != null)
                    .map((m) => ({
                      id: m.id,
                      x: Number(m.adventures!.map_x),
                      y: Number(m.adventures!.map_y),
                      title: m.adventures!.title,
                      label: m.adventures!.map_label || m.adventures!.title,
                    }))}
                />
              </div>
            )}
            <ul className="flex flex-col gap-4">
              {inbox.map((m) => {
                const adv = m.adventures;
                const until = adv?.available_until ?? null;
                const urgent = until
                  ? (new Date(until).getTime() - Date.now()) / (1000 * 60 * 60 * 24) <= 7
                  : false;
                return (
                  <li key={m.id} className="border-b-2 border-black pb-4 shadow-[0_1px_0_#2a241d] last:border-0 last:shadow-none">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="font-heading text-lg text-gold-bright">{adv?.title ?? "Misión"}</h3>
                        <p className={`text-sm ${urgent ? "text-blood-bright" : "text-muted"}`}>
                          {m.groups?.name} · {adv?.leagues?.name ?? "Liga"} · {m.status}
                          {adv?.map_label && <> · {adv.map_label}</>}
                          {until && <> · hasta {fmtDate(until)}{urgent ? " · ventana cerrando" : ""}</>}
                        </p>
                        {adv?.summary && <p className="mt-2 text-sm text-bone">{adv.summary}</p>}
                        {m.adventure_variants && (
                          <p className="mt-1 text-sm text-gold">Variante: {m.adventure_variants.name}</p>
                        )}
                        {(m.adventure_variants?.briefing || adv?.briefing) && (
                          <details className="mt-2">
                            <summary className="cursor-pointer text-sm text-gold">Material para Director (briefing)</summary>
                            <p className="mt-1 whitespace-pre-wrap text-sm text-muted">
                              {m.adventure_variants?.briefing || adv?.briefing}
                            </p>
                            {m.adventure_variants?.rewards_notes && (
                              <p className="mt-2 whitespace-pre-wrap text-sm text-bone">{m.adventure_variants.rewards_notes}</p>
                            )}
                            {Array.isArray(m.adventure_variants?.rewards) && (m.adventure_variants!.rewards as unknown[]).length > 0 && (
                              <ul className="mt-2 list-disc pl-5 text-sm text-muted">
                                {(m.adventure_variants!.rewards as { kind: string; amount?: number; name?: string; qty?: number; notes?: string }[]).map((r, i) => (
                                  <li key={i}>
                                    {r.kind === "gold" && `${r.amount ?? 0} mo`}
                                    {r.kind === "xp" && `${r.amount ?? 0} PX`}
                                    {r.kind === "item" && `${r.qty ?? 1}× ${r.name ?? "objeto"}`}
                                    {r.kind === "other" && (r.name || r.notes || "otro")}
                                  </li>
                                ))}
                              </ul>
                            )}
                            {m.adventure_variants?.director_notes && (
                              <p className="mt-2 text-sm text-muted">{m.adventure_variants.director_notes}</p>
                            )}
                          </details>
                        )}
                        <p className="mt-2 text-xs text-muted">Tus aventureros solo ven título y brief de jugadores; prepáralos en la mesa con este material.</p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {(m.adventure_variants?.pdf_path || m.adventure_variants?.pdf_url || adv?.pdf_path || adv?.pdf_url) && (
                          <form action={openAdventurePdf}>
                            <input type="hidden" name="adventure_id" value={m.adventure_id} />
                            <SubmitButton variant="btn-ghost" className="btn-sm">Ver PDF</SubmitButton>
                          </form>
                        )}
                        {m.status === "enviada" && (
                          <form action={updateAssignmentStatus}>
                            <input type="hidden" name="assignment_id" value={m.id} />
                            <input type="hidden" name="status" value="aceptada" />
                            <SubmitButton className="btn-sm" variant="btn-mana">Aceptar</SubmitButton>
                          </form>
                        )}
                        <Link
                          href={
                            pendingReports.find((r) => r.group_id === m.group_id && r.adventure_id === m.adventure_id)
                              ? `/director/informes/${pendingReports.find((r) => r.group_id === m.group_id && r.adventure_id === m.adventure_id)!.id}`
                              : `/director/grupos/${m.group_id}?adventure=${m.adventure_id}`
                          }
                          className="btn btn-sm"
                        >
                          Rellenar Informe
                        </Link>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </Panel>

          <Panel title="Mis compañías" icon="swords-emblem">
            {groups.length === 0 && (
              <Empty>Aún no diriges ninguna Compañía. Créala con el formulario de la derecha y comparte el código con tus jugadores.</Empty>
            )}
            <div className="grid gap-5 md:grid-cols-2">
              {groups.map((grp) => (
                <Link key={grp.id} href={`/director/grupos/${grp.id}`} className="card-link border border-gold-dark/60 bg-black/30 p-5 hover:no-underline">
                  <h3 className="flex items-center gap-2 text-xl"><Icon name="swords-emblem" className="text-gold" />{grp.name}</h3>
                  {grp.motto && <p className="subtitle-flavor text-sm">«{grp.motto}»</p>}
                  <p className="mt-2 text-sm text-muted">{[grp.city, grp.province, grp.region].filter(Boolean).join(" · ") || "Sin región"}</p>
                  <p className="mt-1 text-sm text-muted">
                    {grp.group_members?.[0]?.count ?? 0} jugadores · código <span className="font-heading text-gold-bright tracking-widest">{grp.group_invites?.code ?? "—"}</span>
                  </p>
                </Link>
              ))}
            </div>
          </Panel>

          <Panel title="Héroes pendientes de validar" icon="wax-seal" id="validar">
            {pendingHeroes.length === 0 && (
              <Empty>No hay Héroes pendientes de validar. Cuando un aventurero forje o edite una ficha, aparecerá aquí.</Empty>
            )}
            <ul className="flex flex-col gap-4">
              {pendingHeroes.map((h) => (
                <li key={h.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b-2 border-black pb-4 shadow-[0_1px_0_#2a241d] last:border-0 last:shadow-none">
                  <Portrait name={h.name} url={h.portrait_url} className="w-14 shrink-0" />
                  <div className="min-w-0 flex-1 basis-48">
                    <Link href={heroPublicPath(h.slug)} className="font-heading text-lg">{h.name}</Link>
                    <p className="text-sm text-muted">
                      {heroIdentityLine({
                        game_system: h.game_system,
                        class: h.class,
                        ancestry: h.ancestry,
                        extra: [`nv ${h.level}`, h.owner?.display_name, h.groups?.name],
                      })}
                    </p>
                  </div>
                  <div className="ml-auto flex gap-2">
                    <Link href={`/director/grupos/${h.group_id}#heroes`} className="btn btn-ghost btn-sm">Revisar</Link>
                    <form action={validateHero}>
                      <input type="hidden" name="hero_id" value={h.id} />
                      <input type="hidden" name="back" value="/director" />
                      <SubmitButton className="btn-sm" pendingText="…"><Icon name="checked-shield" /> Validar</SubmitButton>
                    </form>
                  </div>
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="Informes por enviar" icon="tied-scroll">
            <p className="mb-3 text-sm text-muted">Borradores de Informe de misión que aún no has enviado al Consejo para validar.</p>
            {pendingReports.length === 0 && (
              <Empty>No hay Informes en curso. Tras jugar una Aventura, rellénalo desde «Rellenar Informe» en la misión recibida.</Empty>
            )}
            <ul className="flex flex-col gap-3">
              {pendingReports.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-3">
                  <div>
                    <Link href={`/director/informes/${r.id}`} className="font-heading">{r.adventures?.title}</Link>
                    <p className="text-sm text-muted">{r.groups?.name} · {fmtDate(r.played_on)}</p>
                  </div>
                  <ReportStatusBadge status={r.status} />
                </li>
              ))}
            </ul>
          </Panel>
        </div>

        <Panel title="Fundar una compañía" icon="black-flag" id="fundar">
          {/* Con compañías ya fundadas, el formulario queda plegado: no es la tarea habitual. */}
          <details className="fold" open={groups.length === 0}>
            <summary className="fold__summary">
              <span className="text-sm text-muted">
                {groups.length === 0
                  ? "Crea la Compañía, comparte el código de invitación con tus jugadores e inscríbela en una Liga desde su ficha."
                  : "¿Diriges otra mesa? Funda una nueva Compañía."}
              </span>
              <span className="btn btn-ghost btn-sm shrink-0" aria-hidden>Fundar</span>
            </summary>
          <form action={createGroup} className="mt-4 flex flex-col gap-4">
            <label className="field">
              <span>Nombre</span>
              <input className="input" name="name" required maxLength={80} placeholder="Los Lobos de Robleda" />
            </label>
            <label className="field">
              <span>Lema</span>
              <input className="input" name="motto" maxLength={120} placeholder="Ni un paso atrás" />
            </label>
            <MesaOnlineLocationFields />
            <label className="field">
              <span>Emblema (URL)</span>
              <input className="input" type="url" name="emblem_url" />
            </label>
            <label className="field">
              <span>Historia de la compañía</span>
              <textarea className="input" name="description" rows={4} />
            </label>
            <SubmitButton variant="btn-blood" pendingText="Alzando el estandarte…">Fundar compañía</SubmitButton>
          </form>
          </details>
        </Panel>
      </div>
    </PageShell>
  );
}

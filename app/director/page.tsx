import type { Metadata } from "next";
import { Icon } from "@/components/Icon";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import type { Adventure, AdventureAssignment, Group, Hero, MissionReport } from "@/lib/types";
import { Empty, Flash, PageHeading, Panel, Portrait, ReportStatusBadge } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { createGroup, openAdventurePdf, updateAssignmentStatus, validateHero } from "./actions";
import { WorldMap } from "@/components/WorldMap";
import { fmtDate } from "@/lib/format";

export const metadata: Metadata = { title: "Dirección de juego" };

type MissionRow = AdventureAssignment & {
  adventures: (Adventure & { leagues?: { name: string } | null }) | null;
  groups: { name: string } | null;
};

export default async function DirectorPage({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const sp = await searchParams;
  const { supabase, user } = await requireRole(["director"], "/director");

  const { data: g } = await supabase.from("groups").select("*, group_members(count), group_invites(code)").eq("director_id", user.id).order("name");
  const groups = (g ?? []) as (Group & { group_members: { count: number }[]; group_invites: { code: string } | null })[];
  const ids = groups.map((x) => x.id);

  const [{ data: ph }, { data: pr }, { data: missions }] = ids.length
    ? await Promise.all([
        supabase.from("heroes").select("*, owner:profiles!heroes_owner_id_fkey(display_name), groups(name)").in("group_id", ids).eq("validated", false).neq("status", "caido"),
        supabase.from("mission_reports").select("*, adventures(title), groups(name)").in("group_id", ids).eq("status", "pendiente").order("played_on", { ascending: false }),
        supabase
          .from("adventure_assignments")
          .select("*, adventures(*, leagues(name)), groups(name)")
          .in("group_id", ids)
          .in("status", ["enviada", "aceptada", "jugada"])
          .order("assigned_at", { ascending: false }),
      ])
    : [{ data: [] }, { data: [] }, { data: [] }];
  const pendingHeroes = (ph ?? []) as (Hero & { owner: { display_name: string } | null; groups: { name: string } | null })[];
  const pendingReports = (pr ?? []) as (MissionReport & { adventures: { title: string } | null; groups: { name: string } | null })[];
  const inbox = (missions ?? []) as MissionRow[];

  return (
    <div className="mx-auto max-w-7xl px-4 py-12">
      <PageHeading icon="rolling-dices" title="Mesa del Director" subtitle="Inscribe a tus compañías, recibe misiones del Consejo y da fe de sus gestas." />
      <Flash ok={sp.ok} err={sp.err} />

      <div className="grid gap-10 lg:grid-cols-3">
        <div className="flex flex-col gap-10 lg:col-span-2">
          <Panel title="Misiones recibidas" icon="treasure-map">
            {inbox.length === 0 && <Empty>El Consejo aún no te ha despachado ninguna misión.</Empty>}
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
                        {adv?.briefing && (
                          <details className="mt-2">
                            <summary className="cursor-pointer text-sm text-gold">Briefing de mesa</summary>
                            <p className="mt-1 whitespace-pre-wrap text-sm text-muted">{adv.briefing}</p>
                          </details>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {(adv?.pdf_path || adv?.pdf_url) && (
                          <form action={openAdventurePdf}>
                            <input type="hidden" name="adventure_id" value={m.adventure_id} />
                            <SubmitButton variant="btn-ghost" className="btn-sm">PDF</SubmitButton>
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
                          href={`/director/grupos/${m.group_id}?adventure=${m.adventure_id}`}
                          className="btn btn-sm"
                        >
                          Abrir informe
                        </Link>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </Panel>

          <Panel title="Mis compañías" icon="swords-emblem">
            {groups.length === 0 && <Empty>Aún no diriges ninguna compañía. Funda la primera.</Empty>}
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

          <Panel title="Héroes pendientes de validar" icon="wax-seal">
            {pendingHeroes.length === 0 && <Empty>No hay hojas de personaje esperando tu sello.</Empty>}
            <ul className="flex flex-col gap-4">
              {pendingHeroes.map((h) => (
                <li key={h.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b-2 border-black pb-4 shadow-[0_1px_0_#2a241d] last:border-0 last:shadow-none">
                  <Portrait name={h.name} url={h.portrait_url} className="w-14 shrink-0" />
                  <div className="min-w-0 flex-1 basis-48">
                    <Link href={`/heroes/${h.id}`} className="font-heading text-lg">{h.name}</Link>
                    <p className="text-sm text-muted">
                      {[h.ancestry, h.class].filter(Boolean).join(" ")} · nv {h.level} · {h.owner?.display_name} · {h.groups?.name}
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

          <Panel title="Informes en borrador" icon="tied-scroll">
            {pendingReports.length === 0 && <Empty>No hay informes pendientes.</Empty>}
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

        <Panel title="Fundar una compañía" icon="black-flag">
          <form action={createGroup} className="flex flex-col gap-4">
            <label className="field">
              <span>Nombre</span>
              <input className="input" name="name" required maxLength={80} placeholder="Los Lobos de Robleda" />
            </label>
            <label className="field">
              <span>Lema</span>
              <input className="input" name="motto" maxLength={120} placeholder="Ni un paso atrás" />
            </label>
            <label className="field flex items-center gap-2">
              <input type="checkbox" name="is_online" value="1" />
              <span>Mesa online (no presencial)</span>
            </label>
            <label className="field">
              <span>Comunidad / región</span>
              <input className="input" name="region" placeholder="Castilla y León (opcional si online)" />
            </label>
            <label className="field">
              <span>Provincia</span>
              <input className="input" name="province" placeholder="León" />
            </label>
            <label className="field">
              <span>Ciudad / localidad</span>
              <input className="input" name="city" placeholder="Robleda" />
            </label>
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
        </Panel>
      </div>
    </div>
  );
}

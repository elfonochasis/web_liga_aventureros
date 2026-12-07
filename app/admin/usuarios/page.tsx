import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import type { DirectorRequest, Profile, Role } from "@/lib/types";
import { Empty, Flash, PageHeading, Panel } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { AdminNav } from "@/components/AdminNav";
import { decideDirectorRequest, setRole } from "../actions";
import { fmtDate, roleLabel } from "@/lib/format";

export const metadata: Metadata = { title: "Usuarios · Administración" };

type PendingRequest = DirectorRequest & { profiles: { display_name: string } | null };

export default async function AdminUsersPage({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string; q?: string; rol?: string }> }) {
  const sp = await searchParams;
  const { supabase, user } = await requireRole(["admin"], "/admin/usuarios");

  let q = supabase.from("profiles").select("*").order("display_name").limit(300);
  if (sp.q) q = q.ilike("display_name", `%${sp.q.replace(/[%_]/g, "")}%`);
  if (sp.rol && ["admin", "director", "jugador"].includes(sp.rol)) q = q.eq("role", sp.rol);

  const [{ data }, { data: pendingData }] = await Promise.all([
    q,
    supabase
      .from("director_requests")
      .select("*, profiles(display_name)")
      .eq("status", "pendiente")
      .order("created_at", { ascending: true }),
  ]);

  const users = (data ?? []) as Profile[];
  const pending = (pendingData ?? []) as PendingRequest[];
  const back = `/admin/usuarios?${new URLSearchParams({ ...(sp.q ? { q: sp.q } : {}), ...(sp.rol ? { rol: sp.rol } : {}) })}`;

  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <PageHeading title="Registro de miembros" icon="three-friends" subtitle="Aprueba solicitudes de Director y otorga rangos." />
      <AdminNav current="/admin/usuarios" />
      <Flash ok={sp.ok} err={sp.err} />

      <Panel title="Solicitudes de Director" icon="scroll-unfurled" className="mb-8">
        {pending.length === 0 && <Empty>No hay solicitudes pendientes.</Empty>}
        <ul className="rows">
          {pending.map((r) => (
            <li key={r.id} className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <span className="font-semibold text-[#f2ede2]">{r.profiles?.display_name ?? "Aventurero"}</span>
                <p className="text-sm text-muted">Pedida el {fmtDate(r.created_at)}</p>
                {r.motivation && <p className="mt-2 text-sm text-bone">«{r.motivation}»</p>}
              </div>
              <div className="flex flex-col gap-2 sm:items-end">
                <form action={decideDirectorRequest} className="flex flex-wrap items-center gap-2">
                  <input type="hidden" name="request_id" value={r.id} />
                  <input type="hidden" name="back" value={back} />
                  <input type="hidden" name="decision" value="aprobada" />
                  <SubmitButton variant="btn-mana" className="btn-sm" pendingText="…">Aprobar</SubmitButton>
                </form>
                <form action={decideDirectorRequest} className="flex flex-wrap items-end gap-2">
                  <input type="hidden" name="request_id" value={r.id} />
                  <input type="hidden" name="back" value={back} />
                  <input type="hidden" name="decision" value="rechazada" />
                  <label className="field !mb-0">
                    <span className="sr-only">Nota al rechazar</span>
                    <input className="input !w-44 !py-1" name="decision_note" placeholder="Motivo (opcional)" maxLength={200} />
                  </label>
                  <SubmitButton variant="btn-blood" className="btn-sm" pendingText="…">Rechazar</SubmitButton>
                </form>
              </div>
            </li>
          ))}
        </ul>
      </Panel>

      <form className="mb-6 grid grid-cols-[1fr_auto] items-end gap-3 sm:grid-cols-[1fr_14rem_auto]" action="/admin/usuarios">
        <label className="field col-span-2 sm:col-span-1"><span>Buscar por nombre</span><input className="input" name="q" defaultValue={sp.q ?? ""} /></label>
        <label className="field">
          <span>Rango</span>
          <select className="input" name="rol" defaultValue={sp.rol ?? ""}>
            <option value="">Todos</option>
            {(Object.keys(roleLabel) as Role[]).map((r) => <option key={r} value={r}>{roleLabel[r]}</option>)}
          </select>
        </label>
        <button className="btn" type="submit">Buscar</button>
      </form>

      <Panel>
        {users.length === 0 && <Empty>No se encontró a nadie.</Empty>}
        <ul className="rows">
          {users.map((u) => (
            <li key={u.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <div className="min-w-0">
                <span className="font-semibold text-[#f2ede2]">{u.display_name}</span>
                {u.id === user.id && <span className="ml-2 text-sm text-muted">(tú)</span>}
                <p className="text-sm text-muted">En la Liga desde {fmtDate(u.created_at)}</p>
              </div>
              <form action={setRole} className="flex items-center gap-2">
                <input type="hidden" name="user_id" value={u.id} />
                <input type="hidden" name="back" value={back} />
                <select className="input !w-44 !py-1" name="role" defaultValue={u.role} aria-label={`Rango de ${u.display_name}`}>
                  {(Object.keys(roleLabel) as Role[]).map((r) => <option key={r} value={r}>{roleLabel[r]}</option>)}
                </select>
                <SubmitButton variant="btn-ghost" className="btn-sm" pendingText="…">Otorgar</SubmitButton>
              </form>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}

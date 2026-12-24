import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { Flash, Empty, PageHeading, Panel } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { fmtDate, safePath } from "@/lib/format";
import { markAllNotificationsRead, markNotificationRead } from "../actions";

export const metadata: Metadata = { title: "Notificaciones" };

type Notif = {
  id: string;
  kind: string;
  title: string;
  body: string | null;
  href: string | null;
  read_at: string | null;
  created_at: string;
};

export default async function NotificacionesPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; err?: string }>;
}) {
  const sp = await searchParams;
  const { supabase, user } = await requireRole("any", "/cuenta/notificaciones");
  const { data, error } = await supabase
    .from("notifications")
    .select("id, kind, title, body, href, read_at, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(80);

  const rows = (error ? [] : (data ?? [])) as Notif[];
  const unread = rows.filter((r) => !r.read_at).length;

  return (
    <div className="page-shell mx-auto max-w-4xl px-4 py-6">
      <Link href="/cuenta" className="btn btn-ghost btn-sm mb-6">
        ← Cuenta
      </Link>
      <PageHeading
        icon="scroll-quill"
        title="Notificaciones"
        subtitle={
          unread
            ? `${unread} sin leer · avisos de misiones, validaciones e inscripciones`
            : "Avisos de misiones, validaciones e inscripciones. Todo al día."
        }
        helpKey="cuenta_notificaciones"
      />
      <Flash ok={sp.ok} err={sp.err} />
      {error && (
        <p className="mb-4 text-sm t-red">
          Aún no está disponible la bandeja (aplica la migración de notificaciones en Supabase).
        </p>
      )}
      <Panel title="Bandeja">
        {unread > 0 && (
          <form action={markAllNotificationsRead} className="mb-4 text-right">
            <SubmitButton className="btn-sm" variant="btn-ghost">
              Marcar todas como leídas
            </SubmitButton>
          </form>
        )}
        {rows.length === 0 && <Empty>No hay avisos todavía.</Empty>}
        <ul className="flex flex-col gap-3">
          {rows.map((n) => (
            <li
              key={n.id}
              className={`border-b border-stone-light pb-3 ${n.read_at ? "opacity-70" : ""}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-heading text-gold-bright">{n.title}</p>
                  {n.body && <p className="mt-1 text-sm text-bone">{n.body}</p>}
                  <p className="mt-1 text-xs text-muted">
                    {n.kind} · {fmtDate(n.created_at)}
                    {!n.read_at && " · sin leer"}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {n.href && (
                    <Link href={safePath(n.href, "/cuenta/notificaciones")} className="btn btn-ghost btn-sm">
                      Abrir
                    </Link>
                  )}
                  {!n.read_at && (
                    <form action={markNotificationRead}>
                      <input type="hidden" name="id" value={n.id} />
                      <SubmitButton className="btn-sm" variant="btn-ghost">
                        Leída
                      </SubmitButton>
                    </form>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}

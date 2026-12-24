import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import type { Chronicle, League } from "@/lib/types";
import { Empty, Flash, PageHeading, Panel } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { AdminNav } from "@/components/AdminNav";
import { ChronicleFormFields } from "@/components/ChronicleForm";
import { createChronicle } from "../actions";
import { fmtDate } from "@/lib/format";

export const metadata: Metadata = { title: "Crónicas · Administración" };

export default async function AdminChroniclesPage({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const sp = await searchParams;
  const { supabase } = await requireRole(["admin"], "/admin/cronicas");
  const [{ data }, { data: l }] = await Promise.all([
    supabase.from("chronicles").select("*").order("created_at", { ascending: false }),
    supabase.from("leagues").select("id, name").order("starts_on", { ascending: false }),
  ]);
  const chronicles = (data ?? []) as Chronicle[];
  const leagues = (l ?? []) as Pick<League, "id" | "name">[];

  return (
    <div className="page-shell mx-auto max-w-7xl px-4 py-6">
      <PageHeading title="Scriptorium" icon="quill-ink" subtitle="Aquí se escribe la narrativa que une todas las partidas de la Liga." />
      <AdminNav current="/admin/cronicas" />
      <Flash ok={sp.ok} err={sp.err} />

      <Panel title="Crónicas" icon="open-book" className="mb-10">
        {chronicles.length === 0 && <Empty>Aún no hay crónicas.</Empty>}
        <ul className="flex flex-col gap-3">
          {chronicles.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-light pb-3 last:border-0">
              <div>
                <Link href={`/admin/cronicas/${c.id}`} className="font-heading text-lg">{c.title}</Link>
                <p className="text-sm text-muted">{c.published ? `Publicada el ${fmtDate(c.published_at)}` : "Borrador"}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className={`badge ${c.published ? "badge-venom" : "badge-ghost"}`}>{c.published ? "Publicada" : "Borrador"}</span>
                <Link href={`/admin/cronicas/${c.id}`} className="btn btn-ghost btn-sm">
                  Editar
                </Link>
              </div>
            </li>
          ))}
        </ul>
      </Panel>

      <Panel title="Nueva crónica" icon="quill-ink" id="nueva">
        <form action={createChronicle} className="flex flex-col gap-6">
          <ChronicleFormFields leagues={leagues} />
          <div className="text-right"><SubmitButton variant="btn-blood" pendingText="Secando la tinta…">Guardar crónica</SubmitButton></div>
        </form>
      </Panel>
    </div>
  );
}

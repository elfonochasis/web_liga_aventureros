import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import type { Chronicle, League } from "@/lib/types";
import { Flash, Panel } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { AdminNav } from "@/components/AdminNav";
import { ChronicleFormFields } from "@/components/ChronicleForm";
import { deleteChronicle, updateChronicle } from "../../actions";

export const metadata: Metadata = { title: "Editar crónica · Administración" };

export default async function EditChroniclePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; err?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const { supabase } = await requireRole(["admin"], `/admin/cronicas/${id}`);
  const [{ data }, { data: l }] = await Promise.all([
    supabase.from("chronicles").select("*").eq("id", id).maybeSingle(),
    supabase.from("leagues").select("id, name").order("starts_on", { ascending: false }),
  ]);
  if (!data) notFound();
  const c = data as Chronicle;

  return (
    <div className="page-shell mx-auto max-w-4xl px-4 py-6">
      <AdminNav current="/admin/cronicas" />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="title-epic text-3xl">{c.title}</h1>
        {c.published && <Link href={`/cronicas/${c.slug}`} className="btn btn-ghost btn-sm">Ver publicada</Link>}
      </div>
      <Flash ok={sp.ok} err={sp.err} />
      <Panel title="Editar crónica" icon="quill-ink">
        <form action={updateChronicle} className="flex flex-col gap-6">
          <input type="hidden" name="chronicle_id" value={c.id} />
          <ChronicleFormFields c={c} leagues={(l ?? []) as Pick<League, "id" | "name">[]} />
          <div className="text-right"><SubmitButton>Guardar</SubmitButton></div>
        </form>
      </Panel>
      <form action={deleteChronicle} className="mt-8 text-center">
        <input type="hidden" name="chronicle_id" value={c.id} />
        <SubmitButton variant="btn-ghost" className="btn-sm">Destruir esta crónica</SubmitButton>
      </form>
    </div>
  );
}

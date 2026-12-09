import { redirect } from "next/navigation";

/** Redirige al tablón unificado en /mesas. */
export default async function ReclutamientoPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const q = new URLSearchParams();
  q.set("tab", "recluta");
  if (sp.kind) q.set("kind", sp.kind);
  if (sp.modality) q.set("modality", sp.modality);
  if (sp.region) q.set("region", sp.region);
  if (sp.p) q.set("p", sp.p);
  if (sp.ok) q.set("ok", sp.ok);
  if (sp.err) q.set("err", sp.err);
  redirect(`/mesas?${q}`);
}
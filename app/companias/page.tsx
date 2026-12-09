import { redirect } from "next/navigation";

/** Redirige al directorio unificado en /mesas. */
export default async function CompaniasPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const q = new URLSearchParams();
  q.set("tab", "directorio");
  if (sp.q) q.set("q", sp.q);
  if (sp.region) q.set("region", sp.region);
  if (sp.online) q.set("online", sp.online);
  redirect(`/mesas?${q}`);
}
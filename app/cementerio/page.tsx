import { redirect } from "next/navigation";

/** Redirige al cementerio unificado en /fama. */
export default async function GraveyardRedirectPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const q = new URLSearchParams();
  q.set("tab", "cementerio");
  if (sp.q) q.set("q", sp.q);
  redirect(`/fama?${q}`);
}
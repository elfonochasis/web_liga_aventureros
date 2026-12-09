import { redirect } from "next/navigation";

/** Redirige a la clasificación unificada en /fama. */
export default async function RankingsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const q = new URLSearchParams();
  q.set("tab", "clasificacion");
  if (sp.liga) q.set("liga", sp.liga);
  redirect(`/fama?${q}`);
}
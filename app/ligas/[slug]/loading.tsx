/** Placeholder solo de la zona de pestañas (la cabecera vive en el layout). */
export default function LeagueTabLoading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10" aria-busy="true" aria-live="polite">
      <div className="mb-6 h-10 w-full max-w-xl border-2 border-stone-light bg-ink/[0.06]" />
      <div className="h-48 w-full border-2 border-stone-light bg-ink/[0.04]" />
      <p className="sr-only">Cargando sección de la liga…</p>
    </div>
  );
}

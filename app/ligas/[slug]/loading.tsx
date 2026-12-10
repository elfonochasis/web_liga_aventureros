/** Placeholder solo de la zona de pestañas (la cabecera vive en el layout). */
export default function LeagueTabLoading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10" aria-busy="true" aria-live="polite">
      <div className="mb-6 h-10 w-full max-w-xl animate-pulse rounded bg-black/40" />
      <div className="h-48 w-full animate-pulse rounded bg-black/30" />
      <p className="sr-only">Cargando sección de la liga…</p>
    </div>
  );
}

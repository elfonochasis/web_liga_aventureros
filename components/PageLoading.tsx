/** Esqueleto de panel: reserva el hueco para que el layout no salte al cargar. */
export function PageLoading({ label = "Cargando…" }: { label?: string }) {
  return (
    <div className="page-shell mx-auto max-w-6xl px-4 py-6" aria-busy="true" aria-live="polite">
      <div className="mb-5 h-10 w-2/3 max-w-md border-2 border-stone-light bg-ink/[0.06]" />
      <div className="panel min-h-48">
        <span className="panel-corner tl" />
        <span className="panel-corner tr" />
        <span className="panel-corner bl" />
        <span className="panel-corner br" />
        <div className="h-32 w-full bg-ink/[0.04]" />
      </div>
      <p className="sr-only">{label}</p>
    </div>
  );
}

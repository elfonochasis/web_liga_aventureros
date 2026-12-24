import Link from "next/link";
import { Icon, type GameIconName } from "@/components/Icon";

export type QuestStep = {
  title: string;
  hint: string;
  icon: GameIconName;
  done: boolean;
  href?: string;
  cta?: string;
  /** Acción en línea (p. ej. un formulario corto) en lugar del botón, cuando este es el paso actual. */
  action?: React.ReactNode;
};

/**
 * «Tu camino»: los primeros pasos del jugador como misiones encadenadas.
 * Solo la primera pendiente lleva botón, para que siempre haya una única acción clara.
 */
export function QuestPath({ steps, title = "Tu camino en la Liga" }: { steps: QuestStep[]; title?: string }) {
  const current = steps.findIndex((s) => !s.done);
  if (current === -1) return null;
  const doneCount = steps.filter((s) => s.done).length;
  const almostDone = doneCount >= steps.length - 1;
  return (
    <section
      aria-labelledby="quest-path-title"
      className={`quest-path panel ${almostDone ? "quest-path--compact mb-4" : "mb-6"}`}
    >
      <div className={`flex flex-wrap items-baseline justify-between gap-2 ${almostDone ? "mb-2" : "mb-4"}`}>
        <h2 id="quest-path-title" className="font-heading text-xl text-gold-bright">
          {title}
        </h2>
        <p className="label text-muted">
          {doneCount} de {steps.length} completados
        </p>
      </div>
      <ol className={`grid gap-3 sm:grid-cols-2 lg:grid-cols-4 ${almostDone ? "quest-path__steps--compact" : ""}`}>
        {steps.map((s, i) => {
          const state = s.done ? "done" : i === current ? "current" : "todo";
          return (
            <li key={s.title} className={`quest-step quest-step--${state}`} aria-current={state === "current" ? "step" : undefined}>
              <div className="flex items-center gap-2">
                <span className="quest-step__num" aria-hidden>
                  {s.done ? <Icon name="checked-shield" size={16} /> : i + 1}
                </span>
                <Icon name={s.icon} size={16} className="text-gold" />
                <span className="font-heading text-bone">{s.title}</span>
                {s.done && <span className="sr-only">(hecho)</span>}
              </div>
              {/* En móvil solo el paso actual lleva explicación: la lista se lee de un vistazo. */}
              <p className={`mt-2 text-sm text-muted ${state === "current" ? "" : "hidden sm:block"}`}>{s.hint}</p>
              {state === "current" && s.action}
              {state === "current" && !s.action && s.href && (
                <Link href={s.href} className="btn btn-blood btn-sm mt-3 w-full justify-center">
                  {s.cta ?? "Ir"}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

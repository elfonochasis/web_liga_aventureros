import { requestDirector } from "@/app/jugador/actions";
import { SubmitButton } from "@/components/SubmitButton";
import { Icon } from "@/components/Icon";
import type { DirectorRequest } from "@/lib/types";

/** Solicitud del rango de Director: estado de la última petición y formulario. Vive en Mi cuenta. */
export function DirectorRequestForm({ latest, back }: { latest: DirectorRequest | null; back: string }) {
  const pending = latest?.status === "pendiente";
  return (
    <div className="flex flex-col gap-3">
      <p>
        Dirigir te permite fundar una compañía, validar las fichas de tus jugadores, inscribirla en una liga y enviar los informes de
        cada partida. La organización revisa cada petición.
      </p>
      {pending ? (
        <p className="dialog-box" role="status">
          <span className="dialog-icon">Liga:</span>
          <span>Tu solicitud está pendiente. Cuando la aprueben verás «Dirigir» en el menú.</span>
        </p>
      ) : (
        <>
          {latest?.status === "rechazada" && (
            <p className="text-sm text-muted">
              La última solicitud fue rechazada{latest.decision_note ? `: «${latest.decision_note}»` : "."} Puedes volver a solicitarlo.
            </p>
          )}
          <form action={requestDirector} className="flex flex-col gap-3">
            <input type="hidden" name="back" value={back} />
            <label className="field">
              <span>Cuéntanos algo (opcional)</span>
              <textarea
                className="input"
                name="motivation"
                rows={3}
                maxLength={500}
                placeholder="Qué grupo vas a dirigir, dónde jugáis, tu experiencia como director…"
              />
            </label>
            <SubmitButton variant="btn-mana" pendingText="Enviando…">
              <Icon name="scroll-unfurled" /> Solicitar ser director
            </SubmitButton>
          </form>
        </>
      )}
    </div>
  );
}

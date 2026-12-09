"use client";

/**
 * Ficha del jugador: siempre entra en vista; Editar → Guardar; Enviar a validar al DJ.
 */
import { useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { Panel } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { HeroFormFields } from "@/components/HeroForm";
import { HeroCombatStats } from "@/components/HeroCombatStats";
import { HeroGearPanels } from "@/components/HeroGearPanels";
import { requestHeroValidation, updateHero } from "@/app/jugador/actions";
import type { Hero, HeroInventoryItem, HeroSpellRow } from "@/lib/types";

export function HeroSheetEditor({
  hero,
  groups,
  inventory,
  spells,
}: {
  hero: Hero;
  groups: { id: string; name: string }[];
  inventory: HeroInventoryItem[];
  spells: HeroSpellRow[];
}) {
  const [editing, setEditing] = useState(false);
  const pendingValidation = !hero.validated;

  return (
    <>
      <Panel title="Hoja de personaje" icon="spell-book">
        <div className="mb-4 flex flex-col gap-3">
          {hero.validated ? (
            <p className="dialog-box text-sm">
              <span className="dialog-icon">
                <Icon name="checked-shield" size={16} />
              </span>
              Hoja validada. Puedes pulsar Editar para ajustar la ficha; al guardar quedará pendiente de nueva validación.
            </p>
          ) : (
            <p className="dialog-box text-sm">
              <span className="dialog-icon">
                <Icon name="quill-ink" size={16} />
              </span>
              Borrador pendiente de validación. Cuando esté listo, envíalo a tu Director de compañía.
            </p>
          )}

          <div className="flex flex-wrap gap-2">
            {!editing ? (
              <>
                <button type="button" className="btn btn-sm" onClick={() => setEditing(true)}>
                  <Icon name="quill-ink" /> Editar
                </button>
                {pendingValidation && (
                  <form action={requestHeroValidation}>
                    <input type="hidden" name="hero_id" value={hero.id} />
                    <SubmitButton variant="btn-ghost" className="btn-sm">
                      <Icon name="checked-shield" /> Enviar a validar
                    </SubmitButton>
                  </form>
                )}
                <Link href={`/jugador/heroes/${hero.id}/nivel`} className="btn btn-ghost btn-sm">
                  Subida de nivel
                </Link>
              </>
            ) : (
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(false)}>
                Cancelar edición
              </button>
            )}
          </div>
          {!hero.group_id && pendingValidation && (
            <p className="text-sm text-muted-strong">
              Asigna el héroe a una compañía para poder enviarlo a validar al Director.
            </p>
          )}
        </div>

        {editing ? (
          <form action={updateHero} className="flex flex-col gap-5">
            <input type="hidden" name="hero_id" value={hero.id} />
            <HeroFormFields hero={hero} groups={groups} />
            <div className="text-right">
              <SubmitButton>Guardar cambios</SubmitButton>
            </div>
          </form>
        ) : (
          <fieldset disabled className="pointer-events-none opacity-80">
            <HeroFormFields hero={hero} groups={groups} readOnly />
          </fieldset>
        )}
      </Panel>

      <HeroCombatStats hero={hero} inventory={inventory} />
      <HeroGearPanels hero={hero} inventory={inventory} spells={spells} locked={!editing} />
    </>
  );
}

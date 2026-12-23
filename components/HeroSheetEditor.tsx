"use client";

/**
 * Ficha del jugador: siempre entra en vista; Editar → Guardar; Enviar a validar al DJ.
 * En Clásico la mesa de equipo va primero; el resumen de Simple no se repite.
 */
import { useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { Panel } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { HeroFormFields } from "@/components/HeroForm";
import { HeroCombatStats } from "@/components/HeroCombatStats";
import { HeroGearPanels } from "@/components/HeroGearPanels";
import { HeroSheetViews } from "@/components/HeroSheetMode";
import { HeroSheetReadout } from "@/components/HeroSheetReadout";
import { requestHeroValidation, updateHero } from "@/app/jugador/actions";
import type { Hero, HeroInventoryItem, HeroSpellRow } from "@/lib/types";
import type { CatalogItem, Spell, SystemBundle } from "@/lib/rules";
import { preferImportedRows, spellMatchKey } from "@/lib/rules/foundry/names";

export function HeroSheetEditor({
  hero,
  groups,
  inventory,
  spells,
  bundle,
  ac,
}: {
  hero: Hero;
  groups: { id: string; name: string }[];
  inventory: HeroInventoryItem[];
  spells: HeroSpellRow[];
  bundle?: SystemBundle;
  ac?: number | null;
}) {
  const catalogItems: CatalogItem[] | undefined = bundle
    ? preferImportedRows([
        ...bundle.catalogs.weapons,
        ...bundle.catalogs.armor,
        ...bundle.catalogs.gear,
        ...bundle.catalogs.magicItems,
      ])
    : undefined;
  const catalogSpells: Spell[] | undefined = bundle
    ? preferImportedRows(bundle.catalogs.spells, spellMatchKey)
    : undefined;
  const [editing, setEditing] = useState(false);
  const pendingValidation = !hero.validated;

  const groupName = groups.find((g) => g.id === hero.group_id)?.name;
  const readout = <HeroSheetReadout hero={hero} groupName={groupName} ac={ac} />;
  const gear = (
    <HeroGearPanels
      hero={hero}
      inventory={inventory}
      spells={spells}
      locked={!editing}
      catalogItems={catalogItems}
      catalogSpells={catalogSpells}
      ac={ac}
    />
  );
  const sheet = (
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
        <HeroSheetViews simple={readout} classic={null} />
      )}
    </Panel>
  );
  const combat = <HeroCombatStats hero={hero} inventory={inventory} bundle={bundle} />;

  return (
    <HeroSheetViews
      simple={
        <>
          {sheet}
          {combat}
          {gear}
        </>
      }
      classic={
        <>
          {gear}
          {sheet}
          {combat}
        </>
      }
    />
  );
}

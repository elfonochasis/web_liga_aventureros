"use client";

/**
 * Ficha del jugador: siempre entra en vista; Editar → Guardar; Enviar a validar al DJ.
 * En Clásico la mesa de equipo va primero; el resumen de Simple no se repite.
 */
import { useLayoutEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { Panel } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { HeroFormFields } from "@/components/HeroForm";
import { HeroCombatStats } from "@/components/HeroCombatStats";
import { HeroGearPanels } from "@/components/HeroGearPanels";
import { HeroSheetViews } from "@/components/HeroSheetMode";
import { HeroSheetReadout } from "@/components/HeroSheetReadout";
import { HeroSheetVitalsStrip } from "@/components/HeroAttrSockets";
import { SectionTabs } from "@/components/SectionTabs";
import { requestHeroValidation, updateHero } from "@/app/jugador/actions";
import type { Hero, HeroInventoryItem, HeroSpellRow } from "@/lib/types";
import type { CatalogItem, Spell, SystemBundle } from "@/lib/rules";
import { matchKey, preferImportedRows, spellMatchKey } from "@/lib/rules/foundry/names";

export function HeroSheetEditor({
  hero,
  groups,
  inventory,
  spells,
  bundle,
  ac,
  traits,
}: {
  hero: Hero;
  groups: { id: string; name: string }[];
  inventory: HeroInventoryItem[];
  spells: HeroSpellRow[];
  bundle?: SystemBundle;
  ac?: number | null;
  /** Rejilla de rasgos (servidor): pestaña propia en Simple y en Clásico. */
  traits?: ReactNode;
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
  // El equipo se desbloquea desde su propio panel, sin pasar por la pestaña Hoja.
  const [gearEditing, setGearEditingState] = useState(false);
  // Cada acción recarga la ficha: «Editando el equipo» se recuerda en la pestaña para seguir añadiendo.
  const gearKey = `liga_gear_edit_${hero.id}`;
  useLayoutEffect(() => {
    try {
      if (window.sessionStorage.getItem(gearKey) === "1") setGearEditingState(true);
    } catch {
      /* Sin sessionStorage (modo privado estricto) se empieza bloqueado. */
    }
  }, [gearKey]);
  const setGearEditing = (next: boolean) => {
    setGearEditingState(next);
    try {
      if (next) window.sessionStorage.setItem(gearKey, "1");
      else window.sessionStorage.removeItem(gearKey);
    } catch {
      /* idem */
    }
  };
  const pendingValidation = !hero.validated;

  const groupName = groups.find((g) => g.id === hero.group_id)?.name;
  const readout = <HeroSheetReadout hero={hero} groupName={groupName} ac={ac} />;
  const gear = (
    <HeroGearPanels
      hero={hero}
      inventory={inventory}
      spells={spells}
      locked={!editing && !gearEditing}
      catalogItems={catalogItems}
      catalogSpells={catalogSpells}
      traits={traits}
      classDef={bundle?.classes.find((c) => c.id === hero.class || matchKey(c.name) === matchKey(hero.class))}
      editControl={editing ? undefined : { editing: gearEditing, set: setGearEditing }}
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
              <Link href={`/jugador/heroes/${hero.id}/nivel`} className="quiet-link">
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
          {/* Guardar queda visible mientras se recorre el formulario, por encima del HUD. */}
          <div className="sticky bottom-[calc(var(--hud-h)+0.75rem)] z-10 flex justify-end bg-[rgba(11,9,8,0.92)] py-2">
            <SubmitButton>Guardar cambios</SubmitButton>
          </div>
        </form>
      ) : (
        <HeroSheetViews simple={readout} classic={readout} />
      )}
    </Panel>
  );
  const combat = <HeroCombatStats hero={hero} inventory={inventory} bundle={bundle} />;
  /* PG/CA y atributos viajan con las pestañas: al hacer scroll siguen a la vista. */
  const vitals = <HeroSheetVitalsStrip hero={hero} ac={ac} />;

  return (
    <HeroSheetViews
      simple={
        /* key: al cambiar de vista React no reutiliza la pestaña Hoja de Simple. */
        <SectionTabs
          key="simple"
          label="Secciones de la ficha"
          below={vitals}
          tabs={[
            { id: "hoja", label: "Hoja", content: sheet },
            ...(traits ? [{ id: "rasgos", label: "Rasgos", content: <Panel title="Rasgos" icon="sparkles">{traits}</Panel> }] : []),
            { id: "combate", label: "Combate", content: combat },
            { id: "equipo", label: "Equipo", content: gear },
          ]}
        />
      }
      classic={
        <SectionTabs
          key="classic"
          label="Secciones de la ficha"
          below={vitals}
          tabs={[
            { id: "equipo", label: "Equipo", content: gear },
            { id: "hoja", label: "Hoja", content: sheet },
            { id: "combate", label: "Combate", content: combat },
          ]}
        />
      }
    />
  );
}

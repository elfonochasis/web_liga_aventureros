"use client";

/**
 * Hoja clásica: atributos, huecos, mochila y libro.
 * En edición se arrastra a un hueco con ratón o táctil; Equipar y Guardar siguen para teclado.
 */
import { useRef, useState, type DragEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { IconSlot, type GameIconName } from "@/components/Icon";
import { GenericRuleCard, ItemRuleCard, SpellRuleCard } from "@/components/RuleCard";
import { HeroAttrSockets } from "@/components/HeroAttrSockets";
import { HeroLoadLine } from "@/components/HeroLoadLine";
import { Panel } from "@/components/ui";
import { toggleInventoryEquipped } from "@/app/jugador/actions";
import {
  assignEquipSlots,
  EQUIP_SLOT_LABEL,
  EQUIP_SLOTS,
  legalSlotsFor,
  slotRejectReason,
  type EquipSlotId,
  type SlottedItem,
} from "@/lib/heroes/equip-slots";
import { resolveCatalogIcon } from "@/lib/rules/icons";
import type { CatalogItem, Spell } from "@/lib/rules";
import type { Hero, HeroInventoryItem, HeroSpellRow } from "@/lib/types";

const EMPTY_ICON: Record<(typeof EQUIP_SLOTS)[number], GameIconName> = {
  head: "helmet",
  body: "chest-armor",
  feet: "boots",
  main: "broadsword",
  off: "round-shield",
  cloak: "hood",
  ring1: "ring",
  ring2: "ring",
};

function itemIcon(row: SlottedItem): GameIconName {
  return resolveCatalogIcon({
    gameIcon: row.catalog?.gameIcon,
    kind: row.catalog?.kind ?? row.item.kind,
    name: row.catalog?.name ?? row.item.name,
    tags: row.catalog?.tags,
  });
}

function SlotCell({
  id,
  row,
  actions,
  open,
  onOpen,
  drop,
  onPointerDown,
  onOpenClick,
}: {
  id: (typeof EQUIP_SLOTS)[number];
  row?: SlottedItem;
  actions?: ReactNode;
  open: boolean;
  onOpen?: () => void;
  drop?: {
    legal: boolean;
    onDragOver: (event: DragEvent) => void;
    onDrop: (event: DragEvent) => void;
    onDragStart?: (event: DragEvent) => void;
  };
  onPointerDown?: (event: ReactPointerEvent) => void;
  onOpenClick?: () => void;
}) {
  const label = EQUIP_SLOT_LABEL[id];
  const name = row ? (row.catalog?.name ?? row.item.name) : label;
  const glyph = row ? (
    <IconSlot name={itemIcon(row)} size={48} />
  ) : (
    <IconSlot name={EMPTY_ICON[id]} size={48} className="hero-slot--empty" tone="bone" />
  );
  return (
    <div
      className={`hero-slot${open ? " is-open" : ""}${drop?.legal ? " is-target" : ""}`}
      data-drop-slot={drop ? id : undefined}
      onDragOver={drop?.onDragOver}
      onDrop={drop?.onDrop}
    >
      {row && onOpen ? (
        <button
          type="button"
          className="hero-slot__open"
          aria-expanded={open}
          title={name}
          draggable={!!drop?.onDragStart}
          onDragStart={drop?.onDragStart}
          onPointerDown={onPointerDown}
          onClick={onOpenClick ?? onOpen}
        >
          {glyph}
        </button>
      ) : (
        glyph
      )}
      <span className="hero-slot__name" title={name}>
        {row ? name : label}
      </span>
      {row?.item.qty && row.item.qty > 1 ? <span className="hero-slot__qty tabular-nums">×{row.item.qty}</span> : null}
      {actions}
    </div>
  );
}

function PackCell({
  row,
  actions,
  open,
  onOpen,
  onDragStart,
  onPointerDown,
  onOpenClick,
}: {
  row: SlottedItem;
  actions?: ReactNode;
  open: boolean;
  onOpen: () => void;
  onDragStart?: (event: DragEvent) => void;
  onPointerDown?: (event: ReactPointerEvent) => void;
  onOpenClick?: () => void;
}) {
  const name = row.catalog?.name ?? row.item.name;
  return (
    <div className={`hero-slot${open ? " is-open" : ""}`}>
      <button
        type="button"
        className="hero-slot__open"
        aria-expanded={open}
        title={name}
        draggable={!!onDragStart}
        onDragStart={onDragStart}
        onPointerDown={onPointerDown}
        onClick={onOpenClick ?? onOpen}
      >
        <IconSlot name={itemIcon(row)} size={48} />
      </button>
      <span className="hero-slot__name" title={name}>
        {name}
      </span>
      <span className="hero-slot__qty tabular-nums">×{row.item.qty}</span>
      {actions}
    </div>
  );
}

function ItemDetail({ row, equipped }: { row: SlottedItem; equipped?: boolean }) {
  return row.catalog ? (
    <ItemRuleCard item={row.catalog} qty={row.item.qty} equipped={equipped} defaultOpen />
  ) : (
    <GenericRuleCard
      title={row.item.name}
      kind={row.item.kind}
      meta={`×${row.item.qty}`}
      description={row.item.notes}
      defaultOpen
    />
  );
}

export function HeroClassicSheet({
  hero,
  inventory,
  spells,
  catalogOf,
  spellOf,
  itemActions,
  spellActions,
  spellFooter,
  ac,
  showAttrs = true,
}: {
  hero: Hero;
  inventory: HeroInventoryItem[];
  spells: HeroSpellRow[];
  catalogOf: (item: HeroInventoryItem) => CatalogItem | undefined;
  spellOf: (catalogId: string) => Spell | undefined;
  itemActions?: (item: HeroInventoryItem) => ReactNode;
  spellActions?: (row: HeroSpellRow) => ReactNode;
  spellFooter?: ReactNode;
  ac?: number | null;
  /** La ficha privada ya enseña los atributos en el resumen. */
  showAttrs?: boolean;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [dropError, setDropError] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const itemRef = useRef<HTMLInputElement>(null);
  const equippedRef = useRef<HTMLInputElement>(null);
  const slotRef = useRef<HTMLInputElement>(null);
  const skipClick = useRef(false);
  const pointer = useRef<{ id: string; x: number; y: number } | null>(null);
  const editable = !!itemActions;
  const layout = assignEquipSlots(inventory, catalogOf);
  const pack = inventory.filter((item) => !item.equipped).map((item) => ({ item, catalog: catalogOf(item) }));
  const byLevel = new Map<number, HeroSpellRow[]>();
  for (const row of spells) {
    const level = spellOf(row.catalog_id)?.level ?? 0;
    const list = byLevel.get(level) ?? [];
    list.push(row);
    byLevel.set(level, list);
  }
  const levels = [...byLevel.keys()].sort((a, b) => a - b);
  const openRow = openId ? inventory.find((item) => item.id === openId) : undefined;
  const toggle = (id: string) => setOpenId((cur) => (cur === id ? null : id));
  const dragRow = dragId ? inventory.find((item) => item.id === dragId) : undefined;
  const dragSlots = dragRow ? legalSlotsFor({ item: dragRow, catalog: catalogOf(dragRow) }) : [];

  const submitMove = (itemId: string, equipped: boolean, slot?: EquipSlotId) => {
    if (!itemRef.current || !equippedRef.current || !slotRef.current || !formRef.current) return;
    itemRef.current.value = itemId;
    equippedRef.current.value = equipped ? "1" : "0";
    slotRef.current.value = slot ?? "";
    formRef.current.requestSubmit();
  };

  const startDrag = (itemId: string) => (event: DragEvent) => {
    event.dataTransfer.setData("text/plain", itemId);
    event.dataTransfer.effectAllowed = "move";
    setDragId(itemId);
    setDropError(null);
  };

  const dropOnSlot = (slot: EquipSlotId) => (event: DragEvent) => {
    event.preventDefault();
    const itemId = event.dataTransfer.getData("text/plain") || dragId;
    setDragId(null);
    const item = inventory.find((row) => row.id === itemId);
    if (!item) return;
    const reason = slotRejectReason({ item, catalog: catalogOf(item) }, slot);
    if (reason) {
      setDropError(reason);
      return;
    }
    submitMove(item.id, true, slot);
  };

  const dropOnPack = (event: DragEvent) => {
    event.preventDefault();
    const itemId = event.dataTransfer.getData("text/plain") || dragId;
    setDragId(null);
    const item = inventory.find((row) => row.id === itemId);
    if (!item?.equipped) return;
    submitMove(item.id, false);
  };

  const placeItem = (itemId: string, slot?: EquipSlotId) => {
    const item = inventory.find((row) => row.id === itemId);
    if (!item) return;
    if (!slot) {
      if (item.equipped) submitMove(item.id, false);
      return;
    }
    const reason = slotRejectReason({ item, catalog: catalogOf(item) }, slot);
    if (reason) {
      setDropError(reason);
      return;
    }
    submitMove(item.id, true, slot);
  };

  const startPointer = (itemId: string) => (event: ReactPointerEvent) => {
    if (!editable || event.pointerType === "mouse") return;
    pointer.current = { id: itemId, x: event.clientX, y: event.clientY };
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      /* Sin puntero activo el arrastre sigue por los eventos que burbujean. */
    }
  };

  const movePointer = (event: ReactPointerEvent) => {
    const start = pointer.current;
    if (!start) return;
    if (Math.hypot(event.clientX - start.x, event.clientY - start.y) < 8) return;
    event.preventDefault();
    skipClick.current = true;
    if (dragId !== start.id) {
      setDragId(start.id);
      setDropError(null);
    }
  };

  const endPointer = (event: ReactPointerEvent) => {
    const start = pointer.current;
    pointer.current = null;
    if (!start || !skipClick.current) {
      setDragId(null);
      return;
    }
    const hit = document.elementFromPoint(event.clientX, event.clientY);
    const slot = hit?.closest("[data-drop-slot]")?.getAttribute("data-drop-slot") as EquipSlotId | null;
    const packHit = !!hit?.closest("[data-drop-pack]");
    setDragId(null);
    if (slot) placeItem(start.id, slot);
    else if (packHit) placeItem(start.id);
  };

  const openUnlessDragged = (id: string) => () => {
    if (skipClick.current) {
      skipClick.current = false;
      return;
    }
    toggle(id);
  };

  return (
    <div
      className="hero-classic flex flex-col gap-6"
      onPointerMove={editable ? movePointer : undefined}
      onPointerUp={editable ? endPointer : undefined}
      onPointerCancel={editable ? endPointer : undefined}
    >
      {editable ? (
        <form ref={formRef} action={toggleInventoryEquipped} hidden>
          <input type="hidden" name="hero_id" value={hero.id} />
          <input ref={itemRef} type="hidden" name="item_id" defaultValue="" />
          <input ref={equippedRef} type="hidden" name="equipped" defaultValue="1" />
          <input ref={slotRef} type="hidden" name="equip_slot" defaultValue="" />
        </form>
      ) : null}

      {showAttrs ? (
        <Panel title="Atributos" icon="dice-twenty-faces-twenty">
          <HeroAttrSockets hero={hero} />
          <p className="mt-3 text-sm text-bone tabular-nums">
            {hero.hp}/{hero.hp_max} PG · CA {ac ?? hero.ac ?? "—"} · {hero.gold} mo
          </p>
        </Panel>
      ) : null}

      <Panel title="Equipo" icon="chest-armor">
        <HeroLoadLine hero={hero} inventory={inventory} catalogOf={catalogOf} />
        {editable ? (
          <p className="mb-3 text-sm text-muted-strong">Arrastra un objeto a un hueco, o usa Equipar.</p>
        ) : null}
        {dropError ? (
          <p className="hero-drop-error mb-3 text-sm" role="status">
            {dropError}
          </p>
        ) : null}
        <div className="hero-doll" onDragEnd={() => setDragId(null)}>
          {EQUIP_SLOTS.map((id) => {
            const row = layout.slots[id];
            // Un arma a dos manos ocupa ambas manos: la zurda solo repite el nombre.
            const twoHand = id === "off" && row && layout.slots.main?.item.id === row.item.id;
            return (
              <SlotCell
                key={id}
                id={id}
                row={row}
                open={!!row && openId === row.item.id}
                onOpen={row ? () => toggle(row.item.id) : undefined}
                onOpenClick={row ? openUnlessDragged(row.item.id) : undefined}
                onPointerDown={row && !twoHand && editable ? startPointer(row.item.id) : undefined}
                actions={row && !twoHand ? itemActions?.(row.item) : undefined}
                drop={
                  editable
                    ? {
                        legal: !!dragId && dragSlots.includes(id),
                        onDragOver: (event) => {
                          event.preventDefault();
                        },
                        onDrop: dropOnSlot(id),
                        onDragStart: row && !twoHand ? startDrag(row.item.id) : undefined,
                      }
                    : undefined
                }
              />
            );
          })}
        </div>
        {layout.extra.length > 0 && (
          <>
            <h3 className="label mb-2 mt-4">También equipado</h3>
            <div className="hero-pack">
              {layout.extra.map((row) => (
                <PackCell
                  key={row.item.id}
                  row={row}
                  open={openId === row.item.id}
                  onOpen={() => toggle(row.item.id)}
                  onOpenClick={openUnlessDragged(row.item.id)}
                  onPointerDown={editable ? startPointer(row.item.id) : undefined}
                  actions={itemActions?.(row.item)}
                  onDragStart={editable ? startDrag(row.item.id) : undefined}
                />
              ))}
            </div>
          </>
        )}
        {openRow?.equipped ? (
          <div className="hero-classic__details mt-4">
            <ItemDetail row={{ item: openRow, catalog: catalogOf(openRow) }} equipped />
          </div>
        ) : null}
      </Panel>

      <Panel title="Mochila" icon="backpack">
        <div
          className={`hero-pack-drop${dragId ? " is-target" : ""}`}
          data-drop-pack={editable ? "" : undefined}
          onDragOver={editable ? (event) => event.preventDefault() : undefined}
          onDrop={editable ? dropOnPack : undefined}
        >
          {pack.length === 0 ? (
            <p className="text-sm text-muted-strong">Nada en la mochila.</p>
          ) : (
            <div className="hero-pack">
              {pack.map((row) => (
                <PackCell
                  key={row.item.id}
                  row={row}
                  open={openId === row.item.id}
                  onOpen={() => toggle(row.item.id)}
                  onOpenClick={openUnlessDragged(row.item.id)}
                  onPointerDown={editable ? startPointer(row.item.id) : undefined}
                  actions={itemActions?.(row.item)}
                  onDragStart={editable ? startDrag(row.item.id) : undefined}
                />
              ))}
            </div>
          )}
        </div>
        {openRow && !openRow.equipped ? (
          <div className="hero-classic__details mt-4">
            <ItemDetail row={{ item: openRow, catalog: catalogOf(openRow) }} />
          </div>
        ) : null}
      </Panel>

      <Panel title="Libro de conjuros" icon="spell-book">
        {spells.length === 0 && <p className="text-sm text-muted-strong">Sin conjuros anotados.</p>}
        <div className="hero-spellbook">
          {levels.map((level) => (
            <section key={level} className="hero-spellbook__page">
              <h3 className="label mb-2">{level > 0 ? `Nivel ${level}` : "Trucos"}</h3>
              <ul className="flex flex-col gap-2">
                {(byLevel.get(level) ?? []).map((row) => {
                  const spell = spellOf(row.catalog_id);
                  return (
                    <li key={row.id}>
                      {spell ? (
                        <SpellRuleCard
                          spell={spell}
                          actions={
                            <>
                              {row.prepared && <span className="badge badge-mana">Preparado</span>}
                              {spellActions?.(row)}
                            </>
                          }
                        />
                      ) : (
                        <GenericRuleCard
                          title={row.catalog_id}
                          meta={row.prepared ? "Preparado" : undefined}
                          titleClassName="text-mana"
                          actions={spellActions?.(row)}
                        />
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
        {spellFooter}
      </Panel>
    </div>
  );
}

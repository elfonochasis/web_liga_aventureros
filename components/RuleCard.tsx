"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import {
  itemDetailLines,
  itemMetaChips,
  spellDetailLines,
  type ItemMetaChip,
} from "@/lib/rules/display";
import { inventoryKindText } from "@/lib/format";
import type { CatalogItem, Spell } from "@/lib/rules";
import { resolveCatalogIcon } from "@/lib/rules/icons";
import { foundryPixelSrc, foundrySvgIsShared } from "@/lib/rules/foundry/pixel-svgs";
import { Icon } from "@/components/Icon";

type RuleCardBase = {
  /** Acciones a la derecha de la cabecera (botones, forms). */
  actions?: ReactNode;
  /** Abierto por defecto. Las fichas nacen cerradas. */
  defaultOpen?: boolean;
  className?: string;
};

function MetaChips({ chips }: { chips: ItemMetaChip[] }) {
  if (!chips.length) return null;
  return (
    <span className="rule-card__chips">
      {chips.map((c) =>
        c.badge ? (
          <span
            key={c.key}
            className={`badge ${
              c.badge === "kind" ? "badge-gold" : c.badge === "equipped" ? "badge-venom" : "badge-ghost"
            }`}
          >
            {c.label}
          </span>
        ) : c.emphasize ? (
          <strong key={c.key} className="rule-card__chip-strong tabular-nums">
            {c.label}
          </strong>
        ) : (
          <span key={c.key} className="rule-card__chip tabular-nums">
            {c.label}
          </span>
        ),
      )}
    </span>
  );
}

/** Icono Foundry (SVG) o el set pixelizado de respaldo. */
function RuleGlyph({
  imageUrl,
  gameIcon,
  kind,
  name,
  tags,
  spell,
  size = 48,
}: {
  imageUrl?: string;
  gameIcon?: string;
  kind?: string;
  name?: string;
  tags?: string[];
  spell?: boolean;
  size?: number;
}) {
  const icon = resolveCatalogIcon({ gameIcon, kind, name, tags, spell });
  return (
    <span className="icon-slot icon-slot-gold rule-card__glyph">
      {foundryPixelSrc(imageUrl) ? (
        // PNG 32 px del SVG Foundry único; se pinta a 48 con nearest.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={foundryPixelSrc(imageUrl)!} alt="" width={size} height={size} className="rule-card__icon is-pixel" />
      ) : imageUrl && !foundrySvgIsShared(imageUrl) ? (
        // SVG público del bucket rule-assets; el set pixelizado queda de respaldo.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={imageUrl} alt="" width={size} height={size} className="rule-card__icon" />
      ) : (
        <Icon name={icon} size={size} />
      )}
    </span>
  );
}

function kindClass(kind?: string) {
  if (kind === "weapon") return "rule-card--weapon";
  if (kind === "armor" || kind === "shield") return "rule-card--armor";
  if (kind === "magic") return "rule-card--magic";
  return "rule-card--gear";
}

/** Tarjeta expandible de ítem de catálogo. */
export function ItemRuleCard({
  item,
  actions,
  defaultOpen = false,
  className = "",
  titleClassName = "text-gold",
  qty,
  equipped,
  extraMeta,
}: RuleCardBase & {
  item: CatalogItem;
  titleClassName?: string;
  qty?: number;
  equipped?: boolean;
  extraMeta?: string;
}) {
  const chips = itemMetaChips(item, { qty, equipped });
  if (extraMeta) chips.push({ key: "combat", label: extraMeta, emphasize: true });
  const details = itemDetailLines(item);
  const body = item.notes?.trim();
  return (
    <details className={`rule-card ${kindClass(item.kind)} ${className}`} open={defaultOpen}>
      <summary className="rule-card__summary">
        <span className="rule-card__main">
          <span className={`font-heading rule-card__title ${titleClassName} inline-flex items-center gap-2`}>
            <RuleGlyph imageUrl={item.imageUrl} gameIcon={item.gameIcon} kind={item.kind} name={item.name} tags={item.tags} />
            {item.name}
          </span>
          <MetaChips chips={chips} />
        </span>
        {actions && <span className="rule-card__actions">{actions}</span>}
      </summary>
      <div className="rule-card__body">
        {body ? (
          <p className="text-sm text-bone whitespace-pre-wrap">{body}</p>
        ) : (
          <p className="text-sm text-muted">Sin descripción en el catálogo.</p>
        )}
        {details.length > 0 && (
          <dl className="rule-card__dl">
            {details.map((d) => (
              <div key={d.label} className="rule-card__dl-row">
                <dt>{d.label}</dt>
                <dd className="tabular-nums">
                  <strong>{d.value}</strong>
                </dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </details>
  );
}

/** Tarjeta expandible de conjuro. */
export function SpellRuleCard({
  spell,
  actions,
  defaultOpen = false,
  className = "",
}: RuleCardBase & { spell: Spell }) {
  const details = spellDetailLines(spell);
  const body = spell.description?.trim();
  return (
    <details className={`rule-card rule-card--spell ${className}`} open={defaultOpen}>
      <summary className="rule-card__summary">
        <span className="rule-card__main">
          <span className="font-heading rule-card__title text-mana inline-flex items-center gap-2">
            <RuleGlyph imageUrl={spell.imageUrl} gameIcon={spell.gameIcon} spell name={spell.name} />
            {spell.name}
          </span>
          <span className="rule-card__chips">
            <span className="badge badge-mana">Nv. {spell.level}</span>
            {spell.lists?.slice(0, 2).map((l) => (
              <span key={l} className="badge badge-ghost">
                {l}
              </span>
            ))}
            {spell.range && <strong className="rule-card__chip-strong">{spell.range}</strong>}
            {spell.castingTime && (
              <strong className="rule-card__chip-strong">{spell.castingTime}</strong>
            )}
          </span>
        </span>
        {actions && <span className="rule-card__actions">{actions}</span>}
      </summary>
      <div className="rule-card__body">
        {body && <p className="text-sm text-bone whitespace-pre-wrap">{body}</p>}
        {details.length > 0 && (
          <dl className="rule-card__dl">
            {details.map((d) => (
              <div key={d.label} className="rule-card__dl-row">
                <dt>{d.label}</dt>
                <dd>
                  <strong>{d.value}</strong>
                </dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </details>
  );
}

/** Tarjeta de rasgo / habilidad (clase o especie), estilo hoja Foundry. */
export function FeatureRuleCard({
  title,
  description,
  source,
  level,
  gameIcon,
  imageUrl,
  actions,
  defaultOpen = false,
  className = "",
}: RuleCardBase & {
  title: string;
  description: string;
  source?: "class" | "species" | "general";
  level?: number;
  gameIcon?: string;
  imageUrl?: string;
}) {
  const body = description.trim();
  const head = title.trim();
  const same = foldText(body) === foldText(head);
  const sourceLabel =
    source === "species" ? "Especie" : source === "class" ? "Clase" : source === "general" ? "General" : null;
  return (
    <details className={`rule-card rule-card--feature ${className}`} open={defaultOpen}>
      <summary className="rule-card__summary">
        <span className="rule-card__main">
          <span className="font-heading rule-card__title text-gold-bright inline-flex items-center gap-2">
            <RuleGlyph imageUrl={imageUrl} gameIcon={gameIcon ?? "sparkles"} name={title} />
            {head}
          </span>
          <span className="rule-card__chips">
            {sourceLabel && <span className="badge badge-ghost">{sourceLabel}</span>}
            {level != null && level > 1 && <span className="badge badge-gold">Nv. {level}</span>}
          </span>
        </span>
        {actions && <span className="rule-card__actions">{actions}</span>}
      </summary>
      <div className="rule-card__body">
        {same ? (
          <p className="text-sm text-muted">Sin detalle adicional; edita el rasgo en Administración → Reglas para añadir descripción larga.</p>
        ) : (
          <p className="text-sm text-bone whitespace-pre-wrap">{body || "Sin descripción."}</p>
        )}
      </div>
    </details>
  );
}

function foldText(s: string): string {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

/** Tarjeta genérica (admin listados, tienda sin catálogo completo). */
export function GenericRuleCard({
  title,
  meta,
  kind,
  description,
  href,
  imageUrl,
  actions,
  defaultOpen = false,
  className = "",
  titleClassName = "text-gold",
}: RuleCardBase & {
  title: string;
  meta?: string;
  kind?: string;
  description?: string | null;
  href?: string;
  imageUrl?: string;
  titleClassName?: string;
}) {
  const hasBody = !!(description?.trim());
  return (
    <details className={`rule-card ${kindClass(kind)} ${className}`} open={defaultOpen}>
      <summary className="rule-card__summary">
        <span className="rule-card__main">
          {href ? (
            <Link
              href={href}
              className={`font-heading rule-card__title ${titleClassName} inline-flex items-center gap-2`}
              onClick={(e) => e.stopPropagation()}
            >
              {imageUrl ? <RuleGlyph imageUrl={imageUrl} name={title} kind={kind} /> : null}
              {title}
            </Link>
          ) : (
            <span className={`font-heading rule-card__title ${titleClassName} inline-flex items-center gap-2`}>
              {imageUrl ? <RuleGlyph imageUrl={imageUrl} name={title} kind={kind} /> : null}
              {title}
            </span>
          )}
          <span className="rule-card__chips">
            {kind && <span className="badge badge-gold">{inventoryKindText(kind)}</span>}
            {meta &&
              meta.split(" · ").map((part) => (
                <strong key={part} className="rule-card__chip-strong tabular-nums">
                  {part}
                </strong>
              ))}
          </span>
        </span>
        {actions && <span className="rule-card__actions">{actions}</span>}
      </summary>
      {hasBody && (
        <div className="rule-card__body">
          <p className="text-sm text-bone whitespace-pre-wrap">{description}</p>
        </div>
      )}
    </details>
  );
}

"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import {
  itemDetailLines,
  itemMetaChips,
  spellDetailLines,
  spellMetaLine,
  type ItemMetaChip,
} from "@/lib/rules/display";
import { inventoryKindText } from "@/lib/format";
import type { CatalogItem, Spell } from "@/lib/rules";
import { resolveCatalogIcon } from "@/lib/rules/icons";
import { Icon } from "@/components/Icon";

type RuleCardBase = {
  /** Acciones a la derecha de la cabecera (botones, forms). */
  actions?: ReactNode;
  /** Abierto por defecto. */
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

/** Tarjeta expandible de ítem de catálogo. */
export function ItemRuleCard({
  item,
  actions,
  defaultOpen = true,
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
  /** Línea extra (p. ej. ataque/daño/alcance del héroe). */
  extraMeta?: string;
}) {
  const chips = itemMetaChips(item, { qty, equipped });
  if (extraMeta) chips.push({ key: "combat", label: extraMeta, emphasize: true });
  const details = itemDetailLines(item);
  const body = item.notes?.trim();
  const icon = resolveCatalogIcon({
    gameIcon: item.gameIcon,
    kind: item.kind,
    name: item.name,
    tags: item.tags,
  });
  return (
    <details className={`rule-card ${className}`} open={defaultOpen}>
      <summary className="rule-card__summary">
        <span className="rule-card__main">
          <span className={`font-heading rule-card__title ${titleClassName} inline-flex items-center gap-2`}>
            <Icon name={icon} size={32} />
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
  defaultOpen = true,
  className = "",
}: RuleCardBase & { spell: Spell }) {
  const meta = spellMetaLine(spell);
  const details = spellDetailLines(spell);
  const body = spell.description?.trim();
  const icon = resolveCatalogIcon({ gameIcon: spell.gameIcon, spell: true });
  return (
    <details className={`rule-card ${className}`} open={defaultOpen}>
      <summary className="rule-card__summary">
        <span className="rule-card__main">
          <span className="font-heading rule-card__title text-mana inline-flex items-center gap-2">
            <Icon name={icon} size={32} />
            {spell.name}
          </span>
          {meta && (
            <span className="rule-card__chips">
              <span className="badge badge-mana">Nv. {spell.level}</span>
              {spell.lists?.slice(0, 2).map((l) => (
                <span key={l} className="badge badge-ghost">
                  {l}
                </span>
              ))}
              {spell.castingTime && (
                <strong className="rule-card__chip-strong">{spell.castingTime}</strong>
              )}
            </span>
          )}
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
  actions,
  defaultOpen = true,
  className = "",
}: RuleCardBase & {
  title: string;
  description: string;
  source?: "class" | "species" | "general";
  level?: number;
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
            <Icon name="sparkles" size={32} />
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
  actions,
  defaultOpen = true,
  className = "",
  titleClassName = "text-gold",
}: RuleCardBase & {
  title: string;
  meta?: string;
  /** Tipo de objeto (se muestra como badge en castellano). */
  kind?: string;
  description?: string | null;
  href?: string;
  titleClassName?: string;
}) {
  const hasBody = !!(description?.trim());
  return (
    <details className={`rule-card ${className}`} open={defaultOpen}>
      <summary className="rule-card__summary">
        <span className="rule-card__main">
          {href ? (
            <Link
              href={href}
              className={`font-heading rule-card__title ${titleClassName}`}
              onClick={(e) => e.stopPropagation()}
            >
              {title}
            </Link>
          ) : (
            <span className={`font-heading rule-card__title ${titleClassName}`}>{title}</span>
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

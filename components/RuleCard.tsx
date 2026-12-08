"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import {
  itemDetailLines,
  itemMetaLine,
  spellDetailLines,
  spellMetaLine,
} from "@/lib/rules/display";
import type { CatalogItem, Spell } from "@/lib/rules";

type RuleCardBase = {
  /** Acciones a la derecha de la cabecera (botones, forms). */
  actions?: ReactNode;
  /** Abierto por defecto. */
  defaultOpen?: boolean;
  className?: string;
};

/** Tarjeta expandible de ítem de catálogo. */
export function ItemRuleCard({
  item,
  actions,
  defaultOpen,
  className = "",
  titleClassName = "text-gold",
}: RuleCardBase & { item: CatalogItem; titleClassName?: string }) {
  const meta = itemMetaLine(item);
  const details = itemDetailLines(item);
  const body = item.notes?.trim();
  const hasBody = !!(body || details.length);
  return (
    <details className={`rule-card ${className}`} open={defaultOpen}>
      <summary className="rule-card__summary">
        <span className="rule-card__main">
          <span className={`font-heading rule-card__title ${titleClassName}`}>{item.name}</span>
          {meta && <span className="rule-card__meta tabular-nums">{meta}</span>}
        </span>
        {actions && <span className="rule-card__actions">{actions}</span>}
      </summary>
      {hasBody && (
        <div className="rule-card__body">
          {body && <p className="text-sm text-bone whitespace-pre-wrap">{body}</p>}
          {details.length > 0 && (
            <dl className="rule-card__dl">
              {details.map((d) => (
                <div key={d.label} className="rule-card__dl-row">
                  <dt>{d.label}</dt>
                  <dd className="tabular-nums">{d.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      )}
    </details>
  );
}

/** Tarjeta expandible de conjuro. */
export function SpellRuleCard({
  spell,
  actions,
  defaultOpen,
  className = "",
}: RuleCardBase & { spell: Spell }) {
  const meta = spellMetaLine(spell);
  const details = spellDetailLines(spell);
  const body = spell.description?.trim();
  return (
    <details className={`rule-card ${className}`} open={defaultOpen}>
      <summary className="rule-card__summary">
        <span className="rule-card__main">
          <span className="font-heading rule-card__title text-mana">{spell.name}</span>
          {meta && <span className="rule-card__meta tabular-nums">{meta}</span>}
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
                <dd>{d.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </details>
  );
}

/** Tarjeta genérica (admin listados, tienda sin catálogo completo). */
export function GenericRuleCard({
  title,
  meta,
  description,
  href,
  actions,
  defaultOpen,
  className = "",
  titleClassName = "text-gold",
}: RuleCardBase & {
  title: string;
  meta?: string;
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
          {meta && <span className="rule-card__meta tabular-nums">{meta}</span>}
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

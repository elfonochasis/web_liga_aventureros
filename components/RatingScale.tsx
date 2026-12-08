"use client";

import { useId, useState } from "react";

const LABELS = ["Muy pobre", "Flojo", "Correcto", "Bueno", "Excelente"] as const;

/**
 * Escala 1–5 con sellos de piedra (no select genérico).
 * Emite el valor vía input hidden `name` para formularios server actions.
 * Teclado: flechas / Home / End / dígitos 1–5.
 */
export function RatingScale({
  name = "rating",
  defaultValue = 0,
  required = true,
  label = "Valoración",
}: {
  name?: string;
  defaultValue?: number;
  required?: boolean;
  label?: string;
}) {
  const id = useId();
  const initial = defaultValue >= 1 && defaultValue <= 5 ? defaultValue : required ? 0 : 3;
  const [value, setValue] = useState(initial);

  function select(n: number) {
    setValue(n);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    const cur = value >= 1 ? value : 0;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      e.preventDefault();
      select(Math.min(5, cur === 0 ? 1 : cur + 1));
      return;
    }
    if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      e.preventDefault();
      select(Math.max(1, cur === 0 ? 1 : cur - 1));
      return;
    }
    if (e.key === "Home") {
      e.preventDefault();
      select(1);
      return;
    }
    if (e.key === "End") {
      e.preventDefault();
      select(5);
      return;
    }
    if (/^[1-5]$/.test(e.key)) {
      e.preventDefault();
      select(Number(e.key));
    }
  }

  return (
    <fieldset className="field" aria-describedby={`${id}-hint`}>
      <legend className="label mb-2">{label}</legend>
      {/* value vacío + required → el navegador bloquea el submit si no hay sello */}
      <input
        type="text"
        name={name}
        value={value > 0 ? String(value) : ""}
        required={required}
        readOnly
        tabIndex={-1}
        aria-hidden
        className="sr-only"
      />
      <div
        className="rating-scale"
        role="radiogroup"
        aria-label={label}
        aria-required={required || undefined}
        onKeyDown={onKeyDown}
      >
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${n}: ${LABELS[n - 1]}`}
            tabIndex={value === n || (value === 0 && n === 1) ? 0 : -1}
            className={`rating-scale__opt tabular-nums ${value === n ? "is-on" : ""}`}
            onClick={() => select(n)}
          >
            {n}
          </button>
        ))}
      </div>
      <p id={`${id}-hint`} className="mt-1 text-sm text-muted-strong">
        {value > 0 ? LABELS[value - 1] : "Elige un sello del 1 al 5 (también con flechas o teclas 1–5)."}
      </p>
    </fieldset>
  );
}

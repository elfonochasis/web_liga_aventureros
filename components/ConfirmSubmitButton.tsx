"use client";

import { useFormStatus } from "react-dom";
import type { ReactNode } from "react";

/**
 * Submit con confirmación nativa antes de enviar (acciones destructivas).
 * Debe vivir dentro de un <form> (usa useFormStatus).
 */
export function ConfirmSubmitButton({
  children,
  message,
  variant = "btn-ghost",
  pendingText = "…",
  className = "",
}: {
  children: ReactNode;
  /** Texto del diálogo de confirmación. */
  message: string;
  variant?: "" | "btn-blood" | "btn-mana" | "btn-ghost";
  pendingText?: string;
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending || undefined}
      className={`btn ${variant} ${className}`}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
    >
      <span className="submit-swap">
        <span aria-hidden={pending || undefined}>{children}</span>
        <span aria-hidden={!pending || undefined}>{pendingText}</span>
      </span>
    </button>
  );
}

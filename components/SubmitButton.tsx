"use client";

import { useFormStatus } from "react-dom";
import type { ReactNode } from "react";

export function SubmitButton({
  children,
  variant = "",
  pendingText = "Invocando…",
  className = "",
  name,
  value,
  disabled = false,
}: {
  children: ReactNode;
  variant?: "" | "btn-blood" | "btn-mana" | "btn-ghost";
  pendingText?: string;
  className?: string;
  name?: string;
  value?: string;
  disabled?: boolean;
}) {
  const { pending } = useFormStatus();
  const off = pending || disabled;
  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={off}
      aria-busy={pending || undefined}
      className={`btn ${variant} ${className}`}
    >
      <span className="submit-swap">
        <span aria-hidden={pending || undefined}>{children}</span>
        <span aria-hidden={!pending || undefined}>{pendingText}</span>
      </span>
    </button>
  );
}

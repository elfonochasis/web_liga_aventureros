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
}: {
  children: ReactNode;
  variant?: "" | "btn-blood" | "btn-mana" | "btn-ghost";
  pendingText?: string;
  className?: string;
  name?: string;
  value?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={pending}
      aria-busy={pending || undefined}
      className={`btn ${variant} ${className}`}
    >
      {pending ? pendingText : children}
    </button>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";

export type UserMenuLink = {
  href: string;
  label: string;
  post?: boolean;
};

/**
 * Avatar / monograma con menú de cuenta.
 * `panelPlacement`: abajo (esquina superior) o arriba (legado HUD).
 */
export function UserMenu({
  displayName,
  avatarUrl,
  roleLabel,
  links,
  panelPlacement = "up",
}: {
  displayName: string;
  avatarUrl: string | null;
  roleLabel: string;
  links: UserMenuLink[];
  panelPlacement?: "up" | "down";
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const initial = (displayName.trim().charAt(0) || "?").toUpperCase();

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <div className="user-menu" ref={root}>
      <button
        type="button"
        className={`hud-btn user-menu__trigger ${open ? "is-active" : ""}`}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`Cuenta de ${displayName}`}
        onClick={() => setOpen((v) => !v)}
        title={`${displayName} · ${roleLabel}`}
      >
        {avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={avatarUrl} alt="" className="user-menu__avatar" width={28} height={28} />
        ) : (
          <span className="user-menu__mono" aria-hidden>
            {initial}
          </span>
        )}
        <span className="hud-btn-label">Cuenta</span>
      </button>
      {open && (
        <div
          className={`user-menu__panel ${panelPlacement === "down" ? "user-menu__panel--down" : ""}`}
          role="menu"
        >
          <p className="user-menu__head">
            <strong>{displayName}</strong>
            <span className="text-muted"> · {roleLabel}</span>
          </p>
          <ul className="user-menu__list">
            {links.map((l) =>
              l.post ? (
                <li key={l.href}>
                  <form action={l.href} method="post">
                    <button type="submit" className="user-menu__link" role="menuitem">
                      <Icon name="exit-door" size={16} /> {l.label}
                    </button>
                  </form>
                </li>
              ) : (
                <li key={l.href}>
                  <Link href={l.href} className="user-menu__link" role="menuitem" onClick={() => setOpen(false)}>
                    {l.label}
                  </Link>
                </li>
              ),
            )}
          </ul>
        </div>
      )}
    </div>
  );
}

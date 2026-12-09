"use client";

import Link from "next/link";
import { useTransition } from "react";
import { Icon } from "@/components/Icon";
import { NotifBell } from "@/components/NotifBell";
import { UserMenu, type UserMenuLink } from "@/components/UserMenu";
import { setViewMode } from "@/app/actions/view-mode";
import type { ViewMode } from "@/lib/view-mode";

/**
 * Chrome fijo esquina superior derecha: tutorial, switch de rol y cuenta.
 */
export function AccountCorner({
  user,
  unreadNotifs = 0,
  viewMode = null,
}: {
  user?: {
    displayName: string;
    avatarUrl: string | null;
    roleLabel: string;
    links: UserMenuLink[];
  } | null;
  unreadNotifs?: number;
  viewMode?: ViewMode | null;
}) {
  const [pending, startTransition] = useTransition();

  function switchMode(mode: ViewMode) {
    const fd = new FormData();
    fd.set("mode", mode);
    startTransition(() => {
      void setViewMode(fd);
    });
  }

  const viewSwitch =
    viewMode != null ? (
      <div className="view-mode-switch" role="group" aria-label="Vista jugador o director">
        <button
          type="button"
          className={viewMode === "jugador" ? "is-active" : ""}
          disabled={pending}
          onClick={() => switchMode("jugador")}
        >
          Jugador
        </button>
        <button
          type="button"
          className={viewMode === "director" ? "is-active" : ""}
          disabled={pending}
          onClick={() => switchMode("director")}
        >
          Director
        </button>
      </div>
    ) : null;

  return (
    <div className="account-corner" aria-label="Cuenta y ayuda">
      <Link href="/tutorial" className="hud-btn account-corner__tutorial" title="Tutorial" aria-label="Tutorial">
        <Icon name="spell-book" size={16} />
        <span className="hud-btn-label">Tutorial</span>
      </Link>
      {viewSwitch}
      {user ? (
        <>
          <NotifBell unread={unreadNotifs} />
          <UserMenu
            displayName={user.displayName}
            avatarUrl={user.avatarUrl}
            roleLabel={user.roleLabel}
            links={user.links}
            panelPlacement="down"
          />
        </>
      ) : (
        <Link href="/login" className="hud-btn" title="Entrar" aria-label="Entrar">
          <Icon name="entry-door" size={16} />
          <span className="hud-btn-label">Entrar</span>
        </Link>
      )}
    </div>
  );
}

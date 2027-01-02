"use client";

import Link from "next/link";
import { Icon } from "@/components/Icon";
import { NotifBell } from "@/components/NotifBell";
import { UserMenu, type UserMenuLink } from "@/components/UserMenu";

/**
 * Esquina de la cabecera: tutorial, avisos y cuenta.
 */
export function AccountCorner({
  user,
  unreadNotifs = 0,
}: {
  user?: {
    displayName: string;
    avatarUrl: string | null;
    roleLabel: string;
    links: UserMenuLink[];
  } | null;
  unreadNotifs?: number;
}) {
  return (
    <nav className="account-corner" aria-label="Cuenta y ayuda">
      <Link href="/tutorial" className="hud-btn account-corner__tutorial" title="Tutorial" aria-label="Tutorial">
        <Icon name="spell-book" size={16} />
        <span className="hud-btn-label">Tutorial</span>
      </Link>
      <Link href="/compendio" className="hud-btn account-corner__tutorial" title="Compendio" aria-label="Compendio">
        <Icon name="book-cover" size={16} />
        <span className="hud-btn-label">Compendio</span>
      </Link>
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
      ) : null /* Visitante: «Entrar» y «Unirse» están en la navegación. */}
    </nav>
  );
}

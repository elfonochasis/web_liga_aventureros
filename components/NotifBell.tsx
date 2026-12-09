"use client";

import Link from "next/link";
import { Icon } from "@/components/Icon";

/** Campana de notificaciones del HUD (contador al cargar página). */
export function NotifBell({ unread }: { unread: number }) {
  return (
    <Link
      href="/cuenta/notificaciones"
      className={`hud-btn ${unread > 0 ? "is-active" : ""}`}
      title={unread > 0 ? `${unread} sin leer` : "Notificaciones"}
      aria-label={unread > 0 ? `${unread} notificaciones sin leer` : "Notificaciones"}
    >
      <span className="notif-bell">
        <Icon name="scroll-quill" size={16} />
        {unread > 0 && <span className="notif-bell__badge">{unread > 9 ? "9+" : unread}</span>}
      </span>
      <span className="hud-btn-label">Avisos</span>
    </Link>
  );
}

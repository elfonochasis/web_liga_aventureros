"use client";

import { useEffect, useState, useTransition } from "react";
import { clearPushSubscription, savePushSubscription } from "@/app/cuenta/push-actions";

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

/** Activar/desactivar avisos push del navegador (PWA). */
export function PushOptIn({ vapidPublicKey }: { vapidPublicKey: string | null }) {
  const [supported, setSupported] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    const ok = typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window;
    setSupported(ok);
    if (!ok) return;
    navigator.serviceWorker.ready
      .then((reg) => reg.pushManager.getSubscription())
      .then((sub) => setSubscribed(!!sub))
      .catch(() => {});
  }, []);

  if (!supported) {
    return <p className="text-sm text-muted-strong">Tu navegador no admite notificaciones push.</p>;
  }
  if (!vapidPublicKey) {
    return (
      <p className="text-sm text-muted-strong">
        Push disponible cuando la organización configure las claves VAPID del servidor.
      </p>
    );
  }

  function enable() {
    setMsg(null);
    start(async () => {
      try {
        const perm = await Notification.requestPermission();
        if (perm !== "granted") {
          setMsg("Permiso denegado.");
          return;
        }
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapidPublicKey!),
        });
        const json = sub.toJSON();
        const fd = new FormData();
        fd.set("endpoint", json.endpoint || "");
        fd.set("p256dh", json.keys?.p256dh || "");
        fd.set("auth", json.keys?.auth || "");
        fd.set("ua", navigator.userAgent);
        const res = await savePushSubscription(fd);
        if (!res.ok) {
          setMsg(res.err);
          return;
        }
        setSubscribed(true);
        setMsg("Avisos push activados.");
      } catch (e) {
        setMsg(e instanceof Error ? e.message : "No se pudo activar.");
      }
    });
  }

  function disable() {
    setMsg(null);
    start(async () => {
      try {
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.getSubscription();
        const endpoint = sub?.endpoint || "";
        await sub?.unsubscribe();
        const fd = new FormData();
        if (endpoint) fd.set("endpoint", endpoint);
        await clearPushSubscription(fd);
        setSubscribed(false);
        setMsg("Avisos push desactivados.");
      } catch {
        setMsg("No se pudo desactivar.");
      }
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm text-muted-strong">
        Recibe avisos del navegador aunque no tengas la bandeja abierta (requiere instalar o permitir la app).
      </p>
      {subscribed ? (
        <button type="button" className="btn btn-ghost btn-sm self-start" disabled={pending} onClick={disable}>
          Desactivar push
        </button>
      ) : (
        <button type="button" className="btn btn-sm self-start" disabled={pending} onClick={enable}>
          Activar avisos push
        </button>
      )}
      {msg && <p className="text-sm text-gold">{msg}</p>}
    </div>
  );
}

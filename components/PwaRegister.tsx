"use client";

import { useEffect } from "react";

const RELOAD_FLAG = "liga-sw-reloaded";

/**
 * Registra el service worker y recarga una sola vez cuando un worker nuevo
 * toma el control (tras un deploy), para no dejar HTML/JS cacheado viejo.
 */
export function PwaRegister() {
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;

    const buildId =
      (typeof document !== "undefined" && document.documentElement.dataset.buildId) ||
      String(Date.now());

    navigator.serviceWorker
      .register(`/sw.js?v=${encodeURIComponent(buildId)}`)
      .catch(() => {});

    const onControllerChange = () => {
      try {
        if (sessionStorage.getItem(RELOAD_FLAG) === buildId) return;
        sessionStorage.setItem(RELOAD_FLAG, buildId);
      } catch {
        /* sessionStorage puede fallar en modo privado */
      }
      window.location.reload();
    };

    navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);
    return () => {
      navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange);
    };
  }, []);

  return null;
}

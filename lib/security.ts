/**
 * Cabeceras y utilidades de endurecimiento HTTP.
 * CSP pragmática para Next.js App Router + Supabase (sin nonces aún).
 */

export type HeaderPair = { key: string; value: string };

const isProd =
  process.env.NODE_ENV === "production" || process.env.VERCEL_ENV === "production";

const cspDirectives = [
  "default-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "style-src 'self' 'unsafe-inline'",
  // Hidratación de Next.js sin nonces: inline sí. eval solo lo pide React en desarrollo.
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`,
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://*.supabase.in wss://*.supabase.in",
  "media-src 'self' blob:",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  ...(isProd ? ["upgrade-insecure-requests"] : []),
];

/** Cabeceras de seguridad aplicables a toda la app. */
export const SECURITY_HEADERS: HeaderPair[] = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
  },
  { key: "X-DNS-Prefetch-Control", value: "on" },
  {
    key: "Content-Security-Policy",
    value: cspDirectives.join("; "),
  },
  ...(isProd
    ? [
        {
          key: "Strict-Transport-Security",
          value: "max-age=63072000; includeSubDomains; preload",
        } satisfies HeaderPair,
      ]
    : []),
];

/** Zonas privadas: no indexar ni seguir. */
export const PRIVATE_ROBOTS_HEADER: HeaderPair = {
  key: "X-Robots-Tag",
  value: "noindex, nofollow",
};

/**
 * Nombre de archivo seguro para Content-Disposition (ASCII + UTF-8 filename*).
 * Evita inyección de cabeceras y path traversal en el nombre sugerido.
 */
export function attachmentFilename(raw: string, ext: string): string {
  const base = raw
    .normalize("NFKD")
    .replace(/[^\w\-]+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 40);
  const stem = base || "archivo";
  const safeExt = ext.replace(/^\./, "").replace(/[^\w]+/g, "") || "bin";
  const ascii = `${stem}.${safeExt}`;
  const encoded = encodeURIComponent(`${stem}.${safeExt}`);
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encoded}`;
}

/** Solo http(s) para URLs de retrato / recursos externos embebidos. */
export function isHttpUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  try {
    const u = new URL(url);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

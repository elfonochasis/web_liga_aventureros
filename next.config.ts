import path from "node:path";
import { randomBytes } from "node:crypto";
import type { NextConfig } from "next";
import { PRIVATE_ROBOTS_HEADER, SECURITY_HEADERS } from "./lib/security";

const projectRoot = path.resolve(__dirname);
const reactPath = path.join(projectRoot, "node_modules/react");
const reactDomPath = path.join(projectRoot, "node_modules/react-dom");

// Se fija en process.env para que los workers del build (que heredan el entorno) usen la misma clave.
process.env.LIGA_VIEWER_KEY ||= randomBytes(24).toString("hex");

const nextConfig: NextConfig = {
  // Clave por build para firmar las cabeceras internas proxy → servidor (lib/viewer-headers.ts).
  // Solo la usa código de servidor; no se expone al cliente.
  env: { LIGA_VIEWER_KEY: process.env.LIGA_VIEWER_KEY },
  // No filtrar el fingerprint de Next en respuestas.
  poweredByHeader: false,
  // En dev, localhost:3000 puede estar ocupado; el navegador entra por la IP LAN.
  allowedDevOrigins: ["*.*.*.*"],
  images: {
    // Retratos y banners pueden venir de cualquier https.
    remotePatterns: [{ protocol: "https", hostname: "**" }],
    // Imágenes locales optimizables (AVIF/WebP al tamaño de cada pantalla).
    // Las consultas (?v=) se listan explícitamente para no abrir el optimizador a URLs arbitrarias.
    localPatterns: [
      { pathname: "/brand/**", search: "" },
      { pathname: "/arte/**", search: "" },
      { pathname: "/mapas/**", search: "" },
    ],
    formats: ["image/avif", "image/webp"],
  },
  // Ancla Turbopack al proyecto (evita el package-lock del home del usuario).
  turbopack: {
    root: projectRoot,
    resolveAlias: {
      react: reactPath,
      "react-dom": reactDomPath,
    },
  },
  // Misma deduplicación para builds webpack (casing C:\ vs c:\ en Windows).
  webpack: (config) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      react: reactPath,
      "react-dom": reactDomPath,
    };
    return config;
  },
  async headers() {
    const security = SECURITY_HEADERS.map((h) => ({ key: h.key, value: h.value }));
    const privateZone = [PRIVATE_ROBOTS_HEADER].map((h) => ({ key: h.key, value: h.value }));
    return [
      {
        source: "/:path*",
        headers: security,
      },
      {
        source: "/admin/:path*",
        headers: privateZone,
      },
      {
        source: "/director/:path*",
        headers: privateZone,
      },
      {
        source: "/jugador/:path*",
        headers: privateZone,
      },
      {
        // Mapa estático: cache largo (cambia poco).
        source: "/maps/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=86400, stale-while-revalidate=604800",
          },
        ],
      },
      {
        source: "/ui/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=604800, immutable",
          },
        ],
      },
      {
        source: "/og",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=3600, stale-while-revalidate=86400",
          },
        ],
      },
      {
        // El SW debe revalidarse en cada visita para detectar deploys.
        source: "/sw.js",
        headers: [
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate",
          },
        ],
      },
    ];
  },
};

export default nextConfig;

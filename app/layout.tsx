import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Hud } from "@/components/Hud";
import { PwaRegister } from "@/components/PwaRegister";
import { siteUrl } from "@/lib/site";

// Tipografías self-hosted desde @fontsource (SIL OFL): sin descargas de Google
// ni en build ni en runtime. El subconjunto «latin» cubre el español (á, é, ñ, ¿, ¡).
const cinzel = localFont({
  src: [
    { path: "../node_modules/@fontsource/cinzel/files/cinzel-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../node_modules/@fontsource/cinzel/files/cinzel-latin-600-normal.woff2", weight: "600", style: "normal" },
  ],
  variable: "--font-cinzel",
  display: "swap",
  fallback: ["Georgia", "serif"],
});

const sourceSerif = localFont({
  src: [
    { path: "../node_modules/@fontsource/source-serif-4/files/source-serif-4-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../node_modules/@fontsource/source-serif-4/files/source-serif-4-latin-400-italic.woff2", weight: "400", style: "italic" },
    { path: "../node_modules/@fontsource/source-serif-4/files/source-serif-4-latin-600-normal.woff2", weight: "600", style: "normal" },
  ],
  variable: "--font-source-serif",
  display: "swap",
  fallback: ["Iowan Old Style", "Georgia", "serif"],
});

const SITE_NAME = "La Marca del Este · Liga de Aventureros";
const SITE_DESC =
  "Juego organizado de Aventuras en la Marca del Este y Crónicas de la Marca del Este: ligas, fichas, misiones, clasificaciones y cementerio.";

export const metadata: Metadata = {
  title: { default: SITE_NAME, template: "%s · Marca del Este" },
  description: SITE_DESC,
  applicationName: "Liga de Aventureros",
  authors: [{ name: "La Liga de Aventureros" }],
  creator: "La Liga de Aventureros",
  keywords: [
    "La Marca del Este",
    "Liga de Aventureros",
    "Aventuras en la Marca del Este",
    "Crónicas de la Marca del Este",
    "juego organizado",
    "rol",
    "AME",
  ],
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  alternates: { canonical: "/" },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true },
  },
  openGraph: {
    type: "website",
    locale: "es_ES",
    siteName: SITE_NAME,
    title: SITE_NAME,
    description:
      "Juego organizado de Aventuras y Crónicas de la Marca del Este: ligas, gestas, fichas y cementerio.",
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_NAME,
    description: "Ligas, gestas y crónicas de la Marca del Este.",
  },
  category: "games",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Liga Aventureros",
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#0b0908",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const origin = siteUrl();
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        name: SITE_NAME,
        url: origin,
        description: SITE_DESC,
        inLanguage: "es-ES",
      },
      {
        "@type": "Organization",
        name: "La Liga de Aventureros",
        url: origin,
        description: SITE_DESC,
      },
    ],
  };

  const buildId =
    process.env.VERCEL_GIT_COMMIT_SHA ||
    process.env.NEXT_PUBLIC_BUILD_ID ||
    process.env.VERCEL_DEPLOYMENT_ID ||
    "dev";

  return (
    <html lang="es" data-build-id={buildId} className={`${cinzel.variable} ${sourceSerif.variable}`}>
      <head>
        <script
          type="application/ld+json"
          // JSON-LD estático del sitio; sin datos de usuario.
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="flex min-h-screen flex-col">
        <a href="#contenido" className="skip-link">
          Saltar al contenido
        </a>
        <main id="contenido" className="flex-1" tabIndex={-1}>
          {children}
        </main>
        <footer className="mx-auto mt-16 max-w-3xl px-4 py-6 text-center text-sm text-muted-strong">
          <p className="text-bone">
            <span className="text-gold">La Marca del Este</span> · Liga de Aventureros — juego organizado de{" "}
            <em>Aventuras en la Marca del Este</em> y <em>Crónicas de la Marca del Este</em>.
          </p>
          <p className="mt-2 text-sm leading-relaxed">
            Reglamentos © sus autores y editores. Esta web es una herramienta de liga; no sustituye los manuales.
            Tipografías Cinzel y Source Serif 4 (SIL OFL). Iconos de{" "}
            <a href="https://game-icons.net" target="_blank" rel="noopener noreferrer">
              game-icons.net
            </a>{" "}
            (Lorc, Delapouite y colaboradores,{" "}
            <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener noreferrer">
              CC BY 3.0
            </a>
            ), adaptados a pixel art.
          </p>
        </footer>
        <Hud />
        <PwaRegister />
      </body>
    </html>
  );
}

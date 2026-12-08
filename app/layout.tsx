import type { Metadata } from "next";
import "./globals.css";
import { Hud } from "@/components/Hud";

export const metadata: Metadata = {
  title: { default: "La Marca del Este · Liga de Aventureros", template: "%s · Marca del Este" },
  description:
    "Juego organizado de Aventuras en la Marca del Este y Crónicas de la Marca del Este: ligas, fichas, misiones, clasificaciones y cementerio.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  openGraph: {
    type: "website",
    locale: "es_ES",
    siteName: "La Marca del Este · Liga de Aventureros",
    title: "La Marca del Este · Liga de Aventureros",
    description:
      "Juego organizado de Aventuras y Crónicas de la Marca del Este: ligas, gestas, fichas y cementerio.",
  },
  twitter: {
    card: "summary_large_image",
    title: "La Marca del Este · Liga de Aventureros",
    description: "Ligas, gestas y crónicas de la Marca del Este.",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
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
            <a href="https://game-icons.net" target="_blank" rel="noopener noreferrer">game-icons.net</a>{" "}
            (Lorc, Delapouite y colaboradores,{" "}
            <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener noreferrer">
              CC BY 3.0
            </a>
            ), adaptados a pixel art.
          </p>
        </footer>
        <Hud />
      </body>
    </html>
  );
}

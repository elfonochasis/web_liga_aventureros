import type { Metadata } from "next";
import "./globals.css";
import { Hud } from "@/components/Hud";

export const metadata: Metadata = {
  title: { default: "La Liga de Aventureros · La Marca del Este", template: "%s · Liga de Aventureros" },
  description:
    "Competición de compañías de aventureros de La Marca del Este: misiones, clasificaciones, crónicas y el cementerio de los héroes caídos.",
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
        <footer className="mx-auto mt-16 max-w-3xl px-4 py-6 text-center text-sm text-muted">
          <p>
            La Liga de Aventureros es una competición de <span className="text-gold">La Marca del Este</span>.
          </p>
          <p className="mt-1 text-xs">
            Iconos de <a href="https://game-icons.net" target="_blank" rel="noopener noreferrer">game-icons.net</a>{" "}
            (Lorc, Delapouite y colaboradores,{" "}
            <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener noreferrer">
              CC BY 3.0
            </a>
            ), adaptados a pixel art. Los enlaces externos se abren en una ventana nueva.
          </p>
        </footer>
        <Hud />
      </body>
    </html>
  );
}

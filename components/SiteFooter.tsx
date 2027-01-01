import { cookies } from "next/headers";
import { DungeonNavForm } from "./DungeonNavForm";
import { DUNGEON_NAV_COOKIE, parseDungeonNav } from "@/lib/dungeon-nav";
import { getViewer } from "@/lib/auth";
/** Pie legal del sitio: créditos, tipografías e iconos. Vive fuera del HUD. */
export async function SiteFooter() {
  const dungeonNav = parseDungeonNav((await cookies()).get(DUNGEON_NAV_COOKIE)?.value);
  // Con sesión, el ajuste vive en Mi cuenta (enlace «Ajustes» de la franja); aquí solo para visitantes.
  const { profile } = await getViewer();
  return (
    <footer className="site-footer mx-auto mt-16 max-w-3xl px-4 py-8 text-center text-sm text-muted-strong">
      <div className="fleuron !mt-0" aria-hidden />
      {!profile && <DungeonNavForm current={dungeonNav} compact />}
      <p className="text-bone">
        <span className="text-gold">La Marca del Este</span> · Liga de Aventureros — juego organizado de{" "}
        <em>Aventuras en la Marca del Este</em> y <em>Crónicas de la Marca del Este</em>.
      </p>
      <p className="mt-2 text-sm leading-relaxed">
        Reglamentos © sus autores y editores. Esta web es una herramienta de liga; no sustituye los manuales.
        Tipografías IM Fell English y Source Serif 4 (SIL OFL). Planos de mazmorra generados para la Liga, con símbolos de Mark Gosbell (CC0). Iconos de{" "}
        <a href="https://game-icons.net" target="_blank" rel="noopener noreferrer">
          game-icons.net
        </a>{" "}
        (Lorc, Delapouite y colaboradores,{" "}
        <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener noreferrer">
          CC BY 3.0
        </a>
        ). <a href="/creditos">Créditos completos</a>.
      </p>
    </footer>
  );
}

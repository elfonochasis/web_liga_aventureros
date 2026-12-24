/** Pie legal del sitio: créditos, tipografías e iconos. Vive fuera del HUD. */
export function SiteFooter() {
  return (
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
  );
}

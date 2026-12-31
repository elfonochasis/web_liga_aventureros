import type { Metadata } from "next";
import { socialMetadata } from "@/lib/og-meta";
import { PageHeading, PageShell } from "@/components/ui";

export const metadata: Metadata = socialMetadata({
  title: "Créditos",
  description: "Mapas, tipografías e iconos que ilustran la Liga de Aventureros, con su autor y licencia.",
  path: "/creditos",
});

const MAPS = [
  ["Skull Maze of Akhmer", "https://dysonlogos.blog/2021/03/04/skull-maze-of-akhmer-the-visage-in-the-mist/", "Portada"],
  ["Forbidden Halls", "https://dysonlogos.blog/2021/02/11/forbidden-halls/", "Ligas"],
  ["The Long Halls of Taqash-Thesk", "https://dysonlogos.blog/2023/03/30/release-the-kraken-on-the-long-halls-of-taqash-thesk/", "Mesas"],
  ["The Halls of Lost Heroes", "https://dysonlogos.blog/2023/09/08/the-halls-of-lost-heroes/", "Salón de la Fama"],
  ["The Undercrofts of Githaleon", "https://dysonlogos.blog/2021/07/15/the-undercrofts-of-githaleon/", "Cementerio"],
  ["Black Armoury of the Mad King", "https://dysonlogos.blog/2019/05/03/armoury/", "Muro de gestas"],
  ["Gateway of the Twin Demons", "https://dysonlogos.blog/2023/02/15/gateway-of-the-twin-demons/", "Entrar y registro"],
] as const;

export default function CreditsPage() {
  return (
    <PageShell width="read">
      <PageHeading title="Créditos" subtitle="Quién dibujó los mapas y trazó las letras de estas páginas." />
      <article className="parchment">
        <h2>Mapas</h2>
        <p>
          Mapas de mazmorra de <a href="https://dysonlogos.blog" target="_blank" rel="noopener noreferrer">Dyson Logos</a>, con su licencia
          libre de uso comercial con atribución. Teñidos a tinta y reducidos para la web.
        </p>
        <ul>
          {MAPS.map(([title, url, where]) => (
            <li key={url}>
              <a href={url} target="_blank" rel="noopener noreferrer"><em>{title}</em></a> · {where}.
            </li>
          ))}
        </ul>
        <h2>Mapa de la expedición</h2>
        <p>
          El minimapa por el que camina tu héroe dibuja la web como una mazmorra. Sus símbolos son los{" "}
          <a href="https://markgosbell.itch.io/classic-dungeon-map-symbols" target="_blank" rel="noopener noreferrer">
            símbolos clásicos de mazmorra
          </a>{" "}
          de Mark Gosbell (CC0).
        </p>
        <h2>Ornamentos</h2>
        <p>Florón victoriano de WelshPixie (CC0).</p>
        <h2>Tipografías</h2>
        <ul>
          <li>IM Fell English, de Igino Marini, sobre los tipos de John Fell (SIL OFL 1.1).</li>
          <li>Source Serif 4, de Adobe (SIL OFL 1.1).</li>
        </ul>
        <h2>Iconos</h2>
        <p>
          <a href="https://game-icons.net" target="_blank" rel="noopener noreferrer">game-icons.net</a>, de Lorc, Delapouite y colaboradores,
          con licencia <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener noreferrer">CC BY 3.0</a>.
        </p>
        <h2>Marcas</h2>
        <p>
          Los logotipos de La Marca del Este, <em>Aventuras en la Marca del Este</em> y <em>Crónicas de la Marca</em> pertenecen a sus autores y
          editores.
        </p>
      </article>
    </PageShell>
  );
}

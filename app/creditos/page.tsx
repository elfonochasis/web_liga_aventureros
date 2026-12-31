import type { Metadata } from "next";
import { socialMetadata } from "@/lib/og-meta";
import { PageHeading, PageShell } from "@/components/ui";

export const metadata: Metadata = socialMetadata({
  title: "Créditos",
  description: "Grabados, tipografías e iconos que ilustran la Liga de Aventureros, con su autor y licencia.",
  path: "/creditos",
});

const ENGRAVINGS = [
  ["El caballero, la muerte y el diablo (1513)", "Alberto Durero", "https://clevelandart.org/art/1965.231", "Cleveland Museum of Art", "Portada"],
  ["San Jorge matando al dragón (s. XVI)", "Alberto Durero", "https://clevelandart.org/art/1922.248", "Cleveland Museum of Art", "Salón de la Fama"],
  ["Ruinas del castillo de Huys te Kleef (c. 1616)", "Willem Pietersz Buytewech", "https://clevelandart.org/art/1988.22", "Cleveland Museum of Art", "Ligas"],
  ["La taberna (c. 1622)", "Jacques Callot", "https://www.nga.gov/artworks/51640", "National Gallery of Art", "Mesas"],
  ["El caballero y la muerte (1866)", "Rodolphe Bresdin", "https://clevelandart.org/art/1945.348", "Cleveland Museum of Art", "Cementerio"],
  ["La batalla de Clavijo (1470–75)", "Martin Schongauer", "https://clevelandart.org/art/1924.213", "Cleveland Museum of Art", "Muro de gestas"],
  ["Cárceles de invención (1745–50)", "Giovanni Battista Piranesi", "https://clevelandart.org/art/1941.26", "Cleveland Museum of Art", "Entrar y registro"],
] as const;

export default function CreditsPage() {
  return (
    <PageShell width="read">
      <PageHeading title="Créditos" subtitle="Quién grabó, talló y dibujó lo que ves en estas páginas." />
      <article className="parchment">
        <h2>Grabados</h2>
        <p>Obras en dominio público (CC0), pasadas a tinta y reducidas para la web.</p>
        <ul>
          {ENGRAVINGS.map(([title, author, url, museum, where]) => (
            <li key={url}>
              <em>{title}</em>, {author}. <a href={url} target="_blank" rel="noopener noreferrer">{museum}</a> · {where}.
            </li>
          ))}
        </ul>
        <h2>Ornamentos y papel</h2>
        <ul>
          <li>Florón victoriano de WelshPixie (CC0).</li>
          <li>Textura «Old paper sheet» de 810 (CC0), teñida.</li>
        </ul>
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

import type { Metadata } from "next";
import { socialMetadata } from "@/lib/og-meta";
import { PageHeading, PageShell } from "@/components/ui";

export const metadata: Metadata = socialMetadata({
  title: "Créditos",
  description: "Planos, tipografías e iconos que ilustran la Liga de Aventureros, con su autor y licencia.",
  path: "/creditos",
});



export default function CreditsPage() {
  return (
    <PageShell width="read">
      <PageHeading title="Créditos" subtitle="Quién trazó los símbolos, las letras y los iconos de estas páginas." />
      <article className="parchment">
        <h2>Planos de mazmorra</h2>
        <p>
          Todos los planos de la web, de la portada a las migas de pan por las que camina tu héroe, se generan para la Liga con
          código propio. Lo único ajeno son los{" "}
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

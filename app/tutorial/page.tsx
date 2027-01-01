import type { Metadata } from "next";
import { socialMetadata } from "@/lib/og-meta";
import Link from "next/link";
import { getViewer } from "@/lib/auth";
import { PageHeading, PageShell, Panel } from "@/components/ui";

export const metadata: Metadata = socialMetadata({
  title: "Cómo funciona la Liga",
  description:
    "Guía paso a paso: crea tu cuenta, únete a una compañía, forja tu héroe y juega las aventuras de la liga.",
  path: "/tutorial",
});

type Step = { title: string; body: string; href?: string; cta?: string };

function stepsFor(role: "guest" | "jugador" | "director" | "admin"): Step[] {
  const common: Step[] = [
    {
      title: "Conoce el menú",
      body: "Arriba tienes cinco sitios: Inicio, Ligas (temporadas y aventuras), Compañías (directorio y grupos que buscan jugadores), Clasificación (héroes por gestas y caídos) y Novedades (crónicas y actividad). Bajo la cabecera, el camino por la mazmorra te dice dónde estás.",
      href: "/",
      cta: "Ir al Inicio",
    },
    {
      title: "Entra en una liga",
      body: "Cada liga tiene sus pestañas: resumen (pregón, reglas y forja), aventuras, clasificación y gestas de esa liga.",
      href: "/ligas",
      cta: "Ver ligas",
    },
  ];

  if (role === "guest") {
    return [
      ...common,
      {
        title: "Crea tu cuenta",
        body: "Regístrate y pide el código de invitación a tu director, o busca grupo en Compañías → Buscan jugadores.",
        href: "/registro",
        cta: "Registrarse",
      },
      {
        title: "Únete a una compañía",
        body: "Con el código de invitación entras en la compañía. Luego forjarás tu héroe para la liga.",
        href: "/mesas?tab=recluta",
        cta: "Tablón de recluta",
      },
    ];
  }

  if (role === "jugador") {
    return [
      ...common,
      {
        title: "Forja un héroe",
        body: "Desde Mis héroes elige la liga y sigue el asistente. Al terminar, envía la hoja a validar a tu Director.",
        href: "/jugador",
        cta: "Mis héroes",
      },
      {
        title: "Editar y validar",
        body: "La ficha entra en solo lectura: pulsa Editar, guarda (queda sin validar) y Enviar a validar. Tras una misión sellada podrás reajustar equipo.",
        href: "/jugador",
        cta: "Abrir panel",
      },
      {
        title: "Comparte tu gesta",
        body: "En fichas, compañías y ligas usa Compartir para redes o para descargar una imagen al estilo de la Marca.",
        href: "/gestas",
        cta: "Ver la actividad",
      },
    ];
  }

  if (role === "director") {
    return [
      ...common,
      {
        title: "Dirige tus compañías",
        body: "En la cabecera tienes «Dirigir» junto a «Mis héroes». No puedes jugar como miembro en una compañía que diriges.",
        href: "/director",
        cta: "Dirigir",
      },
      {
        title: "Valida hojas e informes",
        body: "Valida héroes antes de misión. Al sellar un informe, los supervivientes quedan editables para el jugador hasta la siguiente validación.",
        href: "/director",
        cta: "Ir a Dirigir",
      },
      {
        title: "Publica recluta",
        body: "Si buscas jugadores, cuelga un cartel desde tu compañía; aparecerá en Compañías → Buscan jugadores.",
        href: "/mesas?tab=recluta",
        cta: "Buscan jugadores",
      },
    ];
  }

  return [
    ...common,
    {
      title: "Administrar",
      body: "Convoca ligas, gestiona usuarios, catálogos de reglas e informes pendientes desde «Administrar».",
      href: "/admin",
      cta: "Administrar",
    },
    {
      title: "También puedes dirigir y jugar",
      body: "«Mis héroes» y «Dirigir» están siempre en la cabecera. Como DJ no formes parte jugable de tus propias compañías.",
      href: "/director",
      cta: "Dirigir",
    },
  ];
}

export default async function TutorialPage() {
  const { profile } = await getViewer();

  let role: "guest" | "jugador" | "director" | "admin" = "guest";
  if (!profile) role = "guest";
  else if (profile.role === "admin") role = "admin";
  else if (profile.role === "director") role = "director";
  else role = "jugador";

  const steps = stepsFor(role);
  const roleLabel =
    role === "guest" ? "visitante" : role === "admin" ? "administrador" : role === "director" ? "director" : "aventurero";

  return (
    <PageShell width="read">
      <PageHeading
        icon="spell-book"
        title="Tutorial"
        subtitle={`Guía rápida para quien consulta como ${roleLabel}. `}
        helpKey="tutorial"
      />

      <ol className="flex flex-col gap-4">
        {steps.map((s, i) => (
          <li key={s.title}>
            <Panel title={`${i + 1}. ${s.title}`} icon="quill-ink">
              <p className="mb-4 text-bone">{s.body}</p>
              {s.href && s.cta && (
                <Link href={s.href} className="btn btn-sm">
                  {s.cta}
                </Link>
              )}
            </Panel>
          </li>
        ))}
      </ol>

      <p className="mt-6 text-center text-sm text-muted-strong">
        ¿Dudas de una pantalla concreta? Usa el botón <span className="text-gold">?</span> junto a los títulos.
      </p>
    </PageShell>
  );
}

import type { Metadata } from "next";
import { socialMetadata } from "@/lib/og-meta";
import Link from "next/link";
import { cookies } from "next/headers";
import { getViewer } from "@/lib/auth";
import { PageHeading, Panel } from "@/components/ui";
import { parseViewMode, VIEW_MODE_COOKIE } from "@/lib/view-mode";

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
      title: "Conoce el recibidor",
      body: "Fuera de una liga usas Inicio, Ligas, Mesas (directorio + recluta), Fama, Crónicas, Gestas y este Tutorial.",
      href: "/",
      cta: "Ir al Inicio",
    },
    {
      title: "Entra en una liga",
      body: "Al abrir una convocatoria, la consola pasa al hub de esa liga: resumen (pregón, reglas y forja), aventuras, clasificación, tienda y gestas.",
      href: "/ligas",
      cta: "Ver ligas",
    },
  ];

  if (role === "guest") {
    return [
      ...common,
      {
        title: "Crea tu cuenta",
        body: "Regístrate, pide el código de mesa a tu Director o mira el tablón de recluta en Mesas.",
        href: "/registro",
        cta: "Registrarse",
      },
      {
        title: "Únete a una mesa",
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
        cta: "Muro de gestas",
      },
    ];
  }

  if (role === "director") {
    return [
      ...common,
      {
        title: "Cambia a vista Director",
        body: "En la consola, el interruptor Jugador/Director reordena atajos. No puedes jugar como miembro en una compañía que diriges.",
        href: "/director",
        cta: "Mesa del Director",
      },
      {
        title: "Valida hojas e informes",
        body: "Valida héroes antes de misión. Al sellar un informe, los supervivientes quedan editables para el jugador hasta la siguiente validación.",
        href: "/director",
        cta: "Ir a la mesa",
      },
      {
        title: "Publica recluta",
        body: "Si buscas jugadores, cuelga un cartel desde la compañía en Mesas → Recluta.",
        href: "/mesas?tab=recluta",
        cta: "Recluta",
      },
    ];
  }

  return [
    ...common,
    {
      title: "Consejo",
      body: "Convoca ligas, gestiona usuarios, catálogos de reglas e informes pendientes desde el Consejo.",
      href: "/admin",
      cta: "Salón del Consejo",
    },
    {
      title: "También puedes dirigir y jugar",
      body: "Usa el interruptor de vista. Como DJ no formes parte jugable de tus propias mesas.",
      href: "/director",
      cta: "Mesa",
    },
  ];
}

export default async function TutorialPage() {
  const { profile } = await getViewer();
  const jar = await cookies();
  const canDirector = profile?.role === "director" || profile?.role === "admin";
  const view = parseViewMode(jar.get(VIEW_MODE_COOKIE)?.value, !!canDirector);

  let role: "guest" | "jugador" | "director" | "admin" = "guest";
  if (!profile) role = "guest";
  else if (profile.role === "admin") role = "admin";
  else if (canDirector && view === "director") role = "director";
  else role = "jugador";

  const steps = stepsFor(role);
  const roleLabel =
    role === "guest" ? "visitante" : role === "admin" ? "Gran Maestre" : role === "director" ? "Director" : "aventurero";

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <PageHeading
        icon="spell-book"
        title="Tutorial"
        subtitle={`Guía rápida para quien consulta como ${roleLabel}. Cambia de vista en la consola si eres Director.`}
        helpKey="tutorial"
      />

      <ol className="flex flex-col gap-6">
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

      <p className="mt-10 text-center text-sm text-muted-strong">
        ¿Dudas de una pantalla concreta? Usa el botón <span className="text-gold">?</span> junto a los títulos.
      </p>
    </div>
  );
}

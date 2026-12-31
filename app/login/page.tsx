import Image from "next/image";
import type { Metadata } from "next";
import Link from "next/link";
import { signIn } from "@/app/auth/actions";
import { SubmitButton } from "@/components/SubmitButton";
import { Flash, PageShell, Panel } from "@/components/ui";
import { safePath } from "@/lib/format";

export const metadata: Metadata = {
  title: "Entrar",
  robots: { index: false, follow: false },
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; ok?: string; err?: string }> }) {
  const sp = await searchParams;
  const next = safePath(sp.next, "/jugador");
  return (
    <PageShell width="auth">
      <div className="mb-5 flex flex-col items-center text-center">
        <div className="page-plate w-full" aria-hidden>
          <Image src="/mapas/puerta-demonios.webp" alt="" fill priority sizes="(max-width: 640px) 100vw, 480px" style={{ objectPosition: "center 88%" }} />
        </div>
        <h1 className="title-tool mt-3 text-3xl">Las puertas de la Liga</h1>
        <p className="subtitle-flavor mt-2">Entra con el correo y la contraseña con los que te registraste en la Liga.</p>
      </div>
      <Flash ok={sp.ok} err={sp.err} />
      <Panel title="Identifícate, viajero" icon="dungeon-gate">
        <form action={signIn} className="flex flex-col gap-4">
          <input type="hidden" name="next" value={next} />
          <label className="field">
            <span>Correo</span>
            <input className="input" type="email" name="email" required autoComplete="email" />
          </label>
          <label className="field">
            <span>Contraseña</span>
            <input className="input" type="password" name="password" required autoComplete="current-password" />
          </label>
          <SubmitButton variant="btn-blood" className="mt-2 w-full" pendingText="Abriendo las puertas…">Entrar en la Liga</SubmitButton>
        </form>
        <p className="mt-5 text-center text-sm text-muted">
          ¿Primera vez aquí? <Link href={next === "/jugador" ? "/registro" : `/registro?next=${encodeURIComponent(next)}`}>Crea tu cuenta de aventurero</Link>
        </p>
      </Panel>
    </PageShell>
  );
}

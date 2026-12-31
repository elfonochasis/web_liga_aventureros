import Image from "next/image";
import type { Metadata } from "next";
import Link from "next/link";
import { safePath } from "@/lib/format";
import { signUp } from "@/app/auth/actions";
import { Flash, PageShell, Panel } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";

export const metadata: Metadata = {
  title: "Unirse a la Liga",
  robots: { index: false, follow: false },
};

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; err?: string; next?: string }>;
}) {
  const sp = await searchParams;
  const next = safePath(sp.next, "/jugador");
  const invited = next.startsWith("/jugador?codigo=");
  return (
    <PageShell width="auth">
      <div className="mb-5 flex flex-col items-center text-center">
        <div className="page-plate w-full" aria-hidden>
          <Image src="/mapas/puerta-demonios.webp" alt="" fill priority sizes="(max-width: 640px) 100vw, 480px" style={{ objectPosition: "center 88%" }} />
        </div>
        <h1 className="title-tool mt-3 text-3xl">Firma en el Libro de la Liga</h1>
        <p className="subtitle-flavor mt-2">Regístrate gratis. Luego podrás unirte a una Compañía y forjar tu primer Héroe.</p>
      </div>
      <Flash ok={sp.ok} err={sp.err} />
      <Panel title="Nuevo aventurero" icon="quill-ink">
        {invited && (
          <p className="mb-4 border border-gold/40 bg-ink/[0.04] p-3 text-sm text-bone">
            <strong className="text-gold">Te han invitado a una Compañía.</strong> Crea tu cuenta y te llevaremos directamente a
            unirte con tu código.
          </p>
        )}
        <form action={signUp} className="flex flex-col gap-4">
          <input type="hidden" name="next" value={next} />
          <label className="field">
            <span>Nombre de jugador</span>
            <input className="input" type="text" name="display_name" required maxLength={60} placeholder="Como te conocerán en la taberna" />
          </label>
          <label className="field">
            <span>Correo</span>
            <input className="input" type="email" name="email" required autoComplete="email" />
          </label>
          <label className="field">
            <span>Contraseña</span>
            <input className="input" type="password" name="password" required minLength={8} autoComplete="new-password" />
            <small>Mínimo 8 caracteres. Guárdala: la usarás cada vez que entres.</small>
          </label>
          <SubmitButton variant="btn-blood" className="mt-2 w-full" pendingText="Firmando en el libro…">Crear cuenta</SubmitButton>
        </form>
        <p className="mt-5 text-center text-sm text-muted">
          Empiezas con rango <strong className="text-gold">Aventurero</strong>. Si vas a dirigir una Compañía, solicita el rango de Director desde{" "}
          <Link href="/jugador" className="text-gold">
            tu panel de jugador
          </Link>{" "}
          cuando hayas entrado.
        </p>
        <p className="mt-3 text-center text-sm">
          ¿Ya estás registrado? <Link href={next === "/jugador" ? "/login" : `/login?next=${encodeURIComponent(next)}`}>Entrar</Link>
        </p>
      </Panel>
    </PageShell>
  );
}

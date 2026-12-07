import type { Metadata } from "next";
import Link from "next/link";
import { signUp } from "@/app/auth/actions";
import { Flash, Panel } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { Crest } from "@/components/Crest";

export const metadata: Metadata = { title: "Unirse a la Liga" };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const sp = await searchParams;
  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="mb-8 flex flex-col items-center text-center">
        <Crest size={72} />
        <h1 className="title-epic mt-4 text-3xl">Firma en el Libro de la Liga</h1>
        <p className="subtitle-flavor mt-2">Todo aventurero empieza como un nombre en un registro polvoriento.</p>
      </div>
      <Flash ok={sp.ok} err={sp.err} />
      <Panel title="Nuevo aventurero" icon="quill-ink">
        <form action={signUp} className="flex flex-col gap-4">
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
            <small>Al menos 8 caracteres.</small>
          </label>
          <SubmitButton variant="btn-blood" className="mt-2 w-full" pendingText="Creando…">Crear cuenta</SubmitButton>
        </form>
        <p className="mt-5 text-center text-sm text-muted">
          Todos los nuevos miembros entran como <strong className="text-gold">Aventurero</strong>. Si vas a dirigir un grupo, pide al Gran Maestre el rango de Director.
        </p>
        <p className="mt-3 text-center text-sm">
          ¿Ya estás registrado? <Link href="/login">Entrar</Link>
        </p>
      </Panel>
    </div>
  );
}

"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { siteUrl } from "@/lib/supabase/env";
import { safePath, str, withMsg } from "@/lib/format";

function safeNext(next: string | null) {
  return safePath(next, "/jugador");
}

export async function signIn(formData: FormData) {
  const email = str(formData, "email");
  const password = str(formData, "password");
  const next = safeNext(str(formData, "next"));
  if (!email || !password) redirect(withMsg(`/login?next=${encodeURIComponent(next)}`, "err", "Faltan el correo o la contraseña."));

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    const msg =
      error.code === "email_not_confirmed"
        ? "Aún no has confirmado tu correo. Abre el enlace que te enviamos al registrarte."
        : error.status === 429
          ? "Demasiados intentos seguidos. Espera unos minutos y vuelve a probar."
          : "Correo o contraseña incorrectos. Revísalos e inténtalo de nuevo.";
    redirect(withMsg(`/login?next=${encodeURIComponent(next)}`, "err", msg));
  }
  redirect(next);
}

export async function signUp(formData: FormData) {
  const email = str(formData, "email");
  const password = str(formData, "password");
  const displayName = str(formData, "display_name");
  // Destino tras registrarse (p. ej. el enlace de invitación de una compañía).
  const next = safeNext(str(formData, "next"));
  const back = next === "/jugador" ? "/registro" : `/registro?next=${encodeURIComponent(next)}`;
  if (!email || !password || !displayName) redirect(withMsg(back, "err", "Rellena todos los campos."));
  if (password.length < 8) redirect(withMsg(back, "err", "La contraseña debe tener al menos 8 caracteres."));

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { display_name: displayName },
      emailRedirectTo: `${siteUrl()}/auth/callback?next=${encodeURIComponent(next)}`,
    },
  });
  if (error) redirect(withMsg(back, "err", signUpError(error)));
  if (data.session) redirect(withMsg(next, "ok", `Bienvenido a la Liga, ${displayName}.`));
  redirect(withMsg(`/login?next=${encodeURIComponent(next)}`, "ok", "Te hemos enviado un correo para confirmar tu cuenta. Abre el enlace y luego entra aquí."));
}

/** Mensajes de Supabase Auth (en inglés) traducidos a algo que cualquiera entienda. */
function signUpError(error: { code?: string; message: string; status?: number }): string {
  const code = error.code ?? "";
  if (code === "user_already_exists" || code === "email_exists" || /already registered/i.test(error.message))
    return "Ya hay una cuenta con ese correo. Entra con él o recupera la contraseña.";
  if (code === "weak_password" || /password/i.test(error.message)) return "Esa contraseña es demasiado débil: usa al menos 8 caracteres y mezcla letras y números.";
  if (code === "email_address_invalid" || /invalid.*email|email.*invalid/i.test(error.message)) return "Ese correo no parece válido.";
  if (code === "over_email_send_rate_limit" || code === "over_request_rate_limit" || error.status === 429)
    return "Demasiados intentos seguidos. Espera unos minutos y vuelve a probar.";
  return "No se ha podido crear la cuenta. Inténtalo de nuevo en un momento.";
}

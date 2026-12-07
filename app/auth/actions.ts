"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { siteUrl } from "@/lib/supabase/env";
import { str, withMsg } from "@/lib/format";

function safeNext(next: string | null) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/jugador";
}

export async function signIn(formData: FormData) {
  const email = str(formData, "email");
  const password = str(formData, "password");
  const next = safeNext(str(formData, "next"));
  if (!email || !password) redirect(withMsg(`/login?next=${encodeURIComponent(next)}`, "err", "Faltan el correo o la contraseña."));

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) redirect(withMsg(`/login?next=${encodeURIComponent(next)}`, "err", "El guardián no reconoce esas credenciales."));
  redirect(next);
}

export async function signUp(formData: FormData) {
  const email = str(formData, "email");
  const password = str(formData, "password");
  const displayName = str(formData, "display_name");
  if (!email || !password || !displayName) redirect(withMsg("/registro", "err", "Rellena todos los campos del pergamino."));
  if (password.length < 8) redirect(withMsg("/registro", "err", "La contraseña debe tener al menos 8 caracteres."));

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { display_name: displayName },
      emailRedirectTo: `${siteUrl()}/auth/callback?next=/jugador`,
    },
  });
  if (error) redirect(withMsg("/registro", "err", error.message));
  if (data.session) redirect(withMsg("/jugador", "ok", `Bienvenido a la Liga, ${displayName}.`));
  redirect(withMsg("/login", "ok", "Te hemos enviado un cuervo (correo) para confirmar tu cuenta."));
}

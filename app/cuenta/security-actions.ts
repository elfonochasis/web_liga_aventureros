"use server";

import { revalidatePath } from "@/lib/revalidate";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { humanError, str, withMsg } from "@/lib/format";

const CUENTA = "/cuenta";
const ADMIN = "/admin";

export async function changePassword(fd: FormData) {
  const { supabase, user } = await requireRole("any", CUENTA);
  const current = str(fd, "current_password");
  const next = str(fd, "new_password");
  const again = str(fd, "new_password_confirm");
  if (!current || !next || !again) {
    redirect(withMsg(CUENTA, "err", "Rellena la contraseña actual y la nueva."));
  }
  if (next.length < 8) {
    redirect(withMsg(CUENTA, "err", "La nueva contraseña debe tener al menos 8 caracteres."));
  }
  if (next !== again) {
    redirect(withMsg(CUENTA, "err", "La confirmación no coincide."));
  }

  const email = user.email;
  if (!email) redirect(withMsg(CUENTA, "err", "Tu cuenta no tiene correo asociado."));

  const { error: signErr } = await supabase.auth.signInWithPassword({ email, password: current });
  if (signErr) redirect(withMsg(CUENTA, "err", "La contraseña actual no es correcta."));

  const { error } = await supabase.auth.updateUser({ password: next });
  if (error) redirect(withMsg(CUENTA, "err", humanError(error.message)));
  redirect(withMsg(CUENTA, "ok", "Contraseña actualizada."));
}

export async function requestAccountDeletion(fd: FormData) {
  const { supabase, user } = await requireRole("any", CUENTA);
  const reason = str(fd, "reason");

  const { data: directed } = await supabase.from("groups").select("id, name").eq("director_id", user.id).limit(5);
  if (directed && directed.length > 0) {
    const names = directed.map((g) => g.name).join(", ");
    redirect(
      withMsg(
        CUENTA,
        "err",
        `Antes de solicitar el borrado debes ceder la dirección de: ${names}.`,
      ),
    );
  }

  const { error } = await supabase.from("account_deletion_requests").insert({
    user_id: user.id,
    reason: reason || null,
    status: "pendiente",
  });
  if (error) {
    if (/unique|duplicate/i.test(error.message)) {
      redirect(withMsg(CUENTA, "err", "Ya tienes una solicitud de borrado pendiente."));
    }
    redirect(withMsg(CUENTA, "err", humanError(error.message)));
  }
  revalidatePath(CUENTA);
  revalidatePath(ADMIN);
  redirect(withMsg(CUENTA, "ok", "Solicitud de borrado enviada. La organización la revisará."));
}

export async function decideAccountDeletion(fd: FormData) {
  const { supabase, user } = await requireRole(["admin"], ADMIN);
  const id = str(fd, "request_id");
  const decision = str(fd, "decision"); // aprobar | rechazar
  const admin_note = str(fd, "admin_note");
  if (!id || (decision !== "aprobar" && decision !== "rechazar")) {
    redirect(withMsg(ADMIN, "err", "Decisión no válida."));
  }

  const { data: req } = await supabase
    .from("account_deletion_requests")
    .select("id, user_id, status")
    .eq("id", id)
    .maybeSingle();
  if (!req || req.status !== "pendiente") {
    redirect(withMsg(ADMIN, "err", "Esa solicitud ya no está pendiente."));
  }

  if (decision === "rechazar") {
    const { error } = await supabase
      .from("account_deletion_requests")
      .update({
        status: "rechazada",
        decided_at: new Date().toISOString(),
        decided_by: user.id,
        admin_note: admin_note || null,
      })
      .eq("id", id);
    if (error) redirect(withMsg(ADMIN, "err", humanError(error.message)));
    revalidatePath(ADMIN);
    redirect(withMsg(ADMIN, "ok", "Solicitud rechazada."));
  }

  const { data: stillDirector } = await supabase
    .from("groups")
    .select("id, name")
    .eq("director_id", req.user_id)
    .limit(3);
  if (stillDirector && stillDirector.length > 0) {
    redirect(
      withMsg(
        ADMIN,
        "err",
        `El usuario aún dirige: ${stillDirector.map((g) => g.name).join(", ")}. Debe ceder la dirección.`,
      ),
    );
  }

  // redirect() lanza una excepción: el error de Auth se guarda y se redirige fuera del try.
  let authError: string | null = null;
  try {
    const { error: delErr } = await createAdminClient().auth.admin.deleteUser(req.user_id);
    if (delErr) authError = delErr.message;
  } catch (e) {
    authError = e instanceof Error ? e.message : "No se pudo borrar en Auth.";
  }
  if (authError) redirect(withMsg(ADMIN, "err", humanError(authError)));

  await supabase
    .from("account_deletion_requests")
    .update({
      status: "aprobada",
      decided_at: new Date().toISOString(),
      decided_by: user.id,
      admin_note: admin_note || null,
    })
    .eq("id", id);

  revalidatePath(ADMIN);
  redirect(withMsg(ADMIN, "ok", "Cuenta borrada."));
}

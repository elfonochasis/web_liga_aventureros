"use server";

import { revalidatePath } from "@/lib/revalidate";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { humanError, str, withMsg } from "@/lib/format";

const BACK = "/cuenta/notificaciones";

export async function markNotificationRead(fd: FormData) {
  const { supabase, user } = await requireRole("any", BACK);
  const id = str(fd, "id");
  if (!id) redirect(withMsg(BACK, "err", "Aviso no válido."));
  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id)
    .is("read_at", null);
  if (error) redirect(withMsg(BACK, "err", humanError(error.message)));
  revalidatePath("/", "layout");
  revalidatePath(BACK);
  redirect(withMsg(BACK, "ok", "Marcada como leída."));
}

export async function markAllNotificationsRead() {
  const { supabase, user } = await requireRole("any", BACK);
  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", user.id)
    .is("read_at", null);
  if (error) redirect(withMsg(BACK, "err", humanError(error.message)));
  revalidatePath("/", "layout");
  revalidatePath(BACK);
  redirect(withMsg(BACK, "ok", "Bandeja al día."));
}

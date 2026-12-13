"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "@/lib/revalidate";
import { requireRole } from "@/lib/auth";
import { VIEW_MODE_COOKIE, type ViewMode } from "@/lib/view-mode";

/** Cambia la vista HUD entre jugador y director. */
export async function setViewMode(fd: FormData) {
  const { profile } = await requireRole("any", "/");
  const raw = String(fd.get("mode") ?? "");
  const canDirector = profile.role === "director" || profile.role === "admin";
  const mode: ViewMode = canDirector && raw === "director" ? "director" : "jugador";
  const jar = await cookies();
  jar.set(VIEW_MODE_COOKIE, mode, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });
  revalidatePath("/", "layout");
}

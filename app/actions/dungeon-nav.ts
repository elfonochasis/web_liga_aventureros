"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { DUNGEON_NAV_COOKIE, parseDungeonNav } from "@/lib/dungeon-nav";

/** Guarda cómo se ve la navegación por la mazmorra. No necesita sesión: es una preferencia del navegador. */
export async function setDungeonNav(fd: FormData) {
  const mode = parseDungeonNav(String(fd.get("mode") ?? ""));
  const jar = await cookies();
  jar.set(DUNGEON_NAV_COOKIE, mode, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  revalidatePath("/", "layout");
}

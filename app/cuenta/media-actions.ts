"use server";

import { revalidatePath } from "@/lib/revalidate";
import { requireRole } from "@/lib/auth";
import { uploadUserMedia } from "@/lib/media/upload";
import { humanError, str } from "@/lib/format";
import type { MediaKind } from "@/lib/media/process";

export type MediaActionResult = { ok: true; url: string } | { ok: false; error: string };

/** Sube avatar del perfil o retrato de héroe (WebP en bucket media). */
export async function uploadMediaAction(fd: FormData): Promise<MediaActionResult> {
  try {
    const { supabase, user } = await requireRole("any", "/cuenta");
    const kind = (str(fd, "kind") || "avatar") as MediaKind;
    if (kind !== "avatar" && kind !== "portrait") {
      return { ok: false, error: "Tipo de imagen no válido." };
    }
    const file = fd.get("image");
    if (!(file instanceof File) || file.size === 0) {
      return { ok: false, error: "Falta la imagen." };
    }

    const { publicUrl } = await uploadUserMedia(user.id, kind, file, str(fd, "pixelated") === "1");

    if (kind === "avatar") {
      const { error } = await supabase.from("profiles").update({ avatar_url: publicUrl }).eq("id", user.id);
      if (error) return { ok: false, error: humanError(error.message) };
      revalidatePath("/", "layout");
      revalidatePath("/cuenta");
      return { ok: true, url: publicUrl };
    }

    const heroId = str(fd, "hero_id");
    if (!heroId) return { ok: false, error: "Falta el héroe." };
    const { data: hero } = await supabase
      .from("heroes")
      .select("id, owner_id")
      .eq("id", heroId)
      .maybeSingle();
    if (!hero || hero.owner_id !== user.id) {
      return { ok: false, error: "No puedes editar el retrato de este héroe." };
    }
    const { error } = await supabase.from("heroes").update({ portrait_url: publicUrl }).eq("id", heroId);
    if (error) return { ok: false, error: humanError(error.message) };
    revalidatePath(`/jugador/heroes/${heroId}`);
    revalidatePath(`/heroes/${heroId}`);
    revalidatePath("/jugador");
    revalidatePath("/cuenta");
    return { ok: true, url: publicUrl };
  } catch (e) {
    return { ok: false, error: humanError(e instanceof Error ? e.message : "No se pudo subir.") };
  }
}

// Solo servidor: la llaman acciones que ya han identificado al usuario. No es una acción pública.
import "server-only";

import { createClient } from "@/lib/supabase/server";
import { optimizeUploadToWebp, type MediaKind } from "@/lib/media/process";

/**
 * Sube un WebP optimizado al bucket `media` bajo `{userId}/{kind}/…`.
 * Devuelve la URL pública.
 */
export async function uploadUserMedia(
  userId: string,
  kind: MediaKind,
  file: File,
  pixelated = false,
): Promise<{ publicUrl: string }> {
  const bytes = Buffer.from(await file.arrayBuffer());
  const { buffer, contentType, ext } = await optimizeUploadToWebp(bytes, kind, pixelated);
  const path = `${userId}/${kind}/${Date.now()}.${ext}`;
  const supabase = await createClient();
  const { error } = await supabase.storage.from("media").upload(path, buffer, {
    contentType,
    upsert: true,
    cacheControl: "31536000",
  });
  if (error) throw new Error(error.message);
  const { data } = supabase.storage.from("media").getPublicUrl(path);
  return { publicUrl: data.publicUrl };
}

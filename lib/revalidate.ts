import { revalidatePath as nextRevalidatePath, revalidateTag } from "next/cache";
import { PUBLIC_DATA_TAG } from "@/lib/public-cache";

/**
 * revalidatePath + invalidación de la caché de datos públicos.
 * Las Server Actions importan este en lugar del de next/cache: así cualquier
 * cambio (validar un informe, editar un héroe, publicar una crónica…) refresca
 * también los datos cacheados de las páginas públicas, sin tocar cada acción.
 */
export function revalidatePath(path: string, type?: "layout" | "page") {
  nextRevalidatePath(path, type);
  revalidateTag(PUBLIC_DATA_TAG, { expire: 0 });
}

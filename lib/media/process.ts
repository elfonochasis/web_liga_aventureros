/**
 * Procesado servidor de imágenes de perfil/retrato: redimensionado + WebP.
 * El recorte y pixelado opcionales llegan ya aplicados desde el cliente.
 */
import sharp from "sharp";

export type MediaKind = "avatar" | "portrait";

const TARGET: Record<MediaKind, { width: number; height: number }> = {
  avatar: { width: 256, height: 256 },
  portrait: { width: 480, height: 640 },
};

const MAX_INPUT_BYTES = 8 * 1024 * 1024;

export async function optimizeUploadToWebp(
  input: Buffer,
  kind: MediaKind,
  pixelated = false,
): Promise<{ buffer: Buffer; contentType: "image/webp"; ext: "webp" }> {
  if (input.byteLength > MAX_INPUT_BYTES) {
    throw new Error("La imagen supera el tamaño máximo (8 MB).");
  }
  const { width, height } = TARGET[kind];
  const buffer = await sharp(input, { failOn: "none" })
    .rotate()
    .resize(width, height, {
      fit: "cover",
      position: "centre",
      kernel: pixelated ? "nearest" : "lanczos3",
    })
    .webp({ quality: 82, effort: 4 })
    .toBuffer();
  return { buffer, contentType: "image/webp", ext: "webp" };
}

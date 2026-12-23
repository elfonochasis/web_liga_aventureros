/**
 * Descarga el zip allowlisted de GitHub y extrae JSON/SVG sin dependencias extra.
 */
import { inflateRawSync } from "node:zlib";

export const FOUNDRY_ZIP_URL =
  "https://codeload.github.com/elfonochasis/foundryvtt_marcadeleste/zip/refs/heads/main";

const MAX_ZIP_BYTES = 80 * 1024 * 1024;
const FETCH_MS = 45_000;

export type ZipFiles = Map<string, Buffer>;

function u16(buf: Buffer, off: number) {
  return buf.readUInt16LE(off);
}
function u32(buf: Buffer, off: number) {
  return buf.readUInt32LE(off);
}

/** Localiza el End of Central Directory. */
function findEocd(buf: Buffer): number {
  const min = Math.max(0, buf.length - 22 - 65535);
  for (let i = buf.length - 22; i >= min; i--) {
    if (u32(buf, i) === 0x06054b50) return i;
  }
  throw new Error("El zip de Foundry no tiene directorio central.");
}

/** Extrae entradas (solo ficheros; ignora directorios). */
export function unzipFoundry(buf: Buffer): ZipFiles {
  const eocd = findEocd(buf);
  const count = u16(buf, eocd + 10);
  let cd = u32(buf, eocd + 16);
  const out: ZipFiles = new Map();

  for (let n = 0; n < count; n++) {
    if (u32(buf, cd) !== 0x02014b50) throw new Error("Directorio central del zip corrupto.");
    const method = u16(buf, cd + 10);
    const compSize = u32(buf, cd + 20);
    const nameLen = u16(buf, cd + 28);
    const extraLen = u16(buf, cd + 30);
    const commentLen = u16(buf, cd + 32);
    const localOff = u32(buf, cd + 42);
    const name = buf.subarray(cd + 46, cd + 46 + nameLen).toString("utf8").replace(/\\/g, "/");
    cd += 46 + nameLen + extraLen + commentLen;
    if (name.endsWith("/")) continue;

    if (u32(buf, localOff) !== 0x04034b50) throw new Error(`Cabecera local inválida: ${name}`);
    const locNameLen = u16(buf, localOff + 26);
    const locExtraLen = u16(buf, localOff + 28);
    const dataStart = localOff + 30 + locNameLen + locExtraLen;
    const packed = buf.subarray(dataStart, dataStart + compSize);
    let data: Buffer;
    if (method === 0) data = Buffer.from(packed);
    else if (method === 8) data = inflateRawSync(packed);
    else throw new Error(`Compresión zip no soportada (${method}) en ${name}`);
    out.set(name, data);
  }
  return out;
}

/** Baja el zip de `main`; URL fija, tope de tamaño y timeout. */
export async function fetchFoundryZip(): Promise<ZipFiles> {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), FETCH_MS);
  try {
    const res = await fetch(FOUNDRY_ZIP_URL, {
      signal: ac.signal,
      redirect: "follow",
      headers: { Accept: "application/zip" },
    });
    if (!res.ok) throw new Error(`GitHub devolvió ${res.status} al bajar el compendio.`);
    const len = Number(res.headers.get("content-length") ?? 0);
    if (len > MAX_ZIP_BYTES) throw new Error("El zip de Foundry supera el tope de tamaño.");
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > MAX_ZIP_BYTES) throw new Error("El zip de Foundry supera el tope de tamaño.");
    return unzipFoundry(buf);
  } finally {
    clearTimeout(timer);
  }
}

/** Quita el prefijo `repo-main/` de las rutas del zip de GitHub. */
export function stripZipRoot(path: string): string {
  const norm = path.replace(/\\/g, "/");
  const i = norm.indexOf("/");
  return i >= 0 ? norm.slice(i + 1) : norm;
}

/**
 * Cabeceras internas que el proxy fija tras verificar la sesión (lib/supabase/proxy.ts).
 * Cualquier valor que envíe el cliente se elimina antes de fijarlas.
 */
export const VIEWER_UID_HEADER = "x-liga-viewer-uid";
export const VIEWER_EMAIL_HEADER = "x-liga-viewer-email";
export const VIEWER_KEY_HEADER = "x-liga-viewer-key";

/**
 * Secreto aleatorio generado en cada build (next.config.ts → env) y compartido solo por
 * el proxy y el servidor. getViewer() únicamente confía en las cabeceras si llevan esta
 * clave: aunque una petición esquivara el proxy, el cliente no puede falsificar la sesión.
 * Solo se importa desde código de servidor, así que nunca llega al navegador.
 */
export const VIEWER_KEY = process.env.LIGA_VIEWER_KEY ?? "";

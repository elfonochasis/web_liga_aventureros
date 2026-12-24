"use client";

import { useEffect } from "react";
import Link from "next/link";

/** Límite de error de la app: reintento y vuelta al inicio, con el mismo kit visual. */
export default function Error({
  error,
  retry,
  reset,
}: {
  error: Error & { digest?: string };
  retry?: () => void;
  reset?: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const recover = retry ?? reset;

  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <h1 className="title-tool text-3xl">No se ha podido abrir esta página</h1>
      <p className="subtitle-flavor mt-4">
        Ha fallado algo al cargar. Puedes reintentarlo; si sigue igual, vuelve al inicio.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        {recover ? (
          <button type="button" className="btn" onClick={() => recover()}>
            Reintentar
          </button>
        ) : null}
        <Link href="/" className="quiet-link">
          Volver al inicio
        </Link>
      </div>
    </div>
  );
}

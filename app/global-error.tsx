"use client";

import "./globals.css";

/** Fallback de error a nivel raíz (sustituye el layout completo). */
export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="es">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          background: "#070605",
          color: "#e4dcc8",
          fontFamily: '"Source Serif 4", Georgia, serif',
          padding: "1.5rem",
          textAlign: "center",
        }}
      >
        <div style={{ maxWidth: "28rem" }}>
          <h1
            style={{
              fontFamily: "Cinzel, Georgia, serif",
              fontWeight: 600,
              fontSize: "1.5rem",
              color: "#c8a85c",
              margin: "0 0 0.75rem",
            }}
          >
            Algo ha fallado
          </h1>
          <p style={{ margin: "0 0 1.25rem", lineHeight: 1.5 }}>
            No se ha podido mostrar la página. Puedes reintentarlo; si el problema sigue, vuelve al inicio.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem", justifyContent: "center" }}>
            <button
              type="button"
              onClick={() => reset()}
              style={{
                fontFamily: "Cinzel, Georgia, serif",
                fontWeight: 600,
                fontSize: "0.875rem",
                color: "#c8a85c",
                background: "#2a241d",
                border: "2px solid #000",
                padding: "0.55rem 1rem",
                minHeight: "2.75rem",
                cursor: "pointer",
              }}
            >
              Reintentar
            </button>
            <a
              href="/"
              style={{
                fontFamily: "Cinzel, Georgia, serif",
                fontWeight: 600,
                fontSize: "0.875rem",
                color: "#c8a85c",
                background: "#0b0908",
                border: "2px solid #000",
                padding: "0.55rem 1rem",
                minHeight: "2.75rem",
                textDecoration: "none",
                display: "inline-flex",
                alignItems: "center",
              }}
            >
              Volver al inicio
            </a>
          </div>
        </div>
      </body>
    </html>
  );
}

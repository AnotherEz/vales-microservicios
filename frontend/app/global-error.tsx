"use client";

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="es">
      <body style={{ margin: 0, minHeight: "100vh", display: "grid", placeItems: "center", fontFamily: "system-ui, sans-serif", background: "#fbf9f9", color: "#2a1418" }}>
        <div style={{ textAlign: "center", padding: 24 }}>
          <h1 style={{ fontSize: 24, margin: "0 0 8px" }}>La aplicación tuvo un problema</h1>
          <p style={{ margin: "0 0 20px", color: "#6b4a50" }}>Recarga para continuar. Tus vales no se modificaron.</p>
          <button onClick={reset} style={{ background: "#a0142b", color: "#fff", border: 0, borderRadius: 10, padding: "12px 20px", fontSize: 15, cursor: "pointer" }}>Reintentar</button>
        </div>
      </body>
    </html>
  );
}

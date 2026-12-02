"use client";
import { RotateCcw, TriangleAlert } from "lucide-react";
import { useEffect } from "react";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <div className="panel" role="alert" style={{ textAlign: "center", padding: "48px 24px", maxWidth: 520, margin: "40px auto" }}>
      <span className="brand-mark" style={{ margin: "0 auto 16px", background: "var(--bad-solid)" }}><TriangleAlert size={18} aria-hidden /></span>
      <h2 style={{ font: "800 22px var(--font-display)", letterSpacing: "-0.02em" }}>Algo salió mal en esta pantalla</h2>
      <p className="muted" style={{ margin: "8px 0 20px" }}>Tus datos no se tocaron. Vuelve a intentarlo; si sigue igual, recarga la página.</p>
      <button className="btn primary" onClick={reset}><RotateCcw size={16} aria-hidden /> Reintentar</button>
    </div>
  );
}

import { Compass } from "lucide-react";
import Link from "next/link";

export default function NoEncontrada() {
  return (
    <div className="panel" style={{ textAlign: "center", padding: "48px 24px", maxWidth: 520, margin: "40px auto" }}>
      <span className="brand-mark" style={{ margin: "0 auto 16px" }}><Compass size={18} aria-hidden /></span>
      <h2 style={{ font: "800 22px var(--font-display)", letterSpacing: "-0.02em" }}>Esa página no existe</h2>
      <p className="muted" style={{ margin: "8px 0 20px" }}>Puede que el enlace esté mal escrito o que la sección ya no esté.</p>
      <Link className="btn primary" href="/">Ir al panel</Link>
    </div>
  );
}

"use client";
import { useEffect, useState } from "react";
import { numero, soles } from "@/lib/format";

export interface Barra { clave: string; etiqueta: string; valor: number }

/** Escala "bonita": el máximo sube a 1, 2, 2.5, 5 × 10ⁿ y se reparte en 4 tramos. */
function escala(max: number) {
  if (max <= 0) return { tope: 4, paso: 1 };
  const exp = Math.pow(10, Math.floor(Math.log10(max)));
  const f = max / exp;
  const tope = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * exp;
  return { tope, paso: tope / 4 };
}

export function BarChart({ datos, activa, onElegir, formato = soles, etiquetaEje }: {
  datos: Barra[]; activa?: string; onElegir?: (clave: string) => void; formato?: (n: number) => string; etiquetaEje: string;
}) {
  // En pantallas angostas el dibujo se hace más pequeño para que los números no se encojan al escalar.
  const [angosto, setAngosto] = useState(false);
  useEffect(() => {
    const m = matchMedia("(max-width: 520px)");
    const f = () => setAngosto(m.matches);
    f();
    m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  }, []);
  const W = angosto ? 340 : 640, H = angosto ? 220 : 240, L = angosto ? 38 : 52, R = 4, T = 14, B = 28;
  const { tope, paso } = escala(Math.max(...datos.map((d) => d.valor), 0));
  const ancho = (W - L - R) / datos.length;
  const barra = Math.min(34, ancho * (angosto ? 0.7 : 0.62));
  const y = (v: number) => T + (1 - v / tope) * (H - T - B);

  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="group" aria-label={etiquetaEje}>
      <defs>
        <linearGradient id="barras" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F0587A" />
          <stop offset="0.55" stopColor="#B81D3B" />
          <stop offset="1" stopColor="#7B1030" />
        </linearGradient>
      </defs>
      {[0, 1, 2, 3, 4].map((i) => {
        const v = i * paso;
        return (
          <g key={i}>
            <line className="gridline" x1={L} x2={W - R} y1={y(v)} y2={y(v)} />
            <text x={L - 8} y={y(v) + 4} textAnchor="end">{v >= 1000 ? `${numero(v / 1000, v % 1000 ? 1 : 0)} mil` : numero(v, 0)}</text>
          </g>
        );
      })}
      {datos.map((d, i) => {
        const cx = L + ancho * i + ancho / 2;
        const alto = Math.max(d.valor > 0 ? 3 : 0, H - B - y(d.valor));
        const dim = activa != null && activa !== "" && activa !== d.clave;
        return (
          <g key={d.clave} style={{ cursor: onElegir && d.valor > 0 ? "pointer" : undefined }} onClick={() => d.valor > 0 && onElegir?.(d.clave)}
            role={onElegir ? "button" : undefined} tabIndex={onElegir && d.valor > 0 ? 0 : undefined}
            aria-label={`${d.etiqueta}: ${formato(d.valor)}`} aria-pressed={onElegir ? activa === d.clave : undefined}
            onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && d.valor > 0 && (e.preventDefault(), onElegir?.(d.clave))}>
            <rect x={cx - ancho / 2} y={T} width={ancho} height={H - T - B} fill="transparent" />
            <rect className={`bar ${dim ? "dim" : ""}`} style={{ "--i": i } as React.CSSProperties} x={cx - barra / 2} y={H - B - alto} width={barra} height={alto} rx={4}>
              <title>{`${d.etiqueta}: ${formato(d.valor)}`}</title>
            </rect>
            {d.valor > 0 && !dim && <text className="val" x={cx} y={H - B - alto - 6} textAnchor="middle">{numero(d.valor, 0)}</text>}
            <text x={cx} y={H - 8} textAnchor="middle" style={activa === d.clave ? { fill: "var(--ink)", fontWeight: 600 } : undefined}>{d.etiqueta}</text>
          </g>
        );
      })}
    </svg>
  );
}

"use client";
import { useEffect, useRef, useState } from "react";

/** Número que sube desde 0 hasta su valor (ease-out exponencial). Respeta «reducir movimiento». */
export function Contador({ valor, formato = (n: number) => String(Math.round(n)), dur = 900 }: { valor: number | null | undefined; formato?: (n: number) => string; dur?: number }) {
  const [v, setV] = useState(0);
  const previo = useRef(0);
  useEffect(() => {
    if (valor == null) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setV(valor); previo.current = valor; return; }
    const desde = previo.current, hasta = valor, t0 = performance.now();
    let id = 0;
    const paso = (t: number) => {
      const p = Math.min(1, (t - t0) / dur);
      const e = p === 1 ? 1 : 1 - Math.pow(2, -10 * p);
      setV(desde + (hasta - desde) * e);
      if (p < 1) id = requestAnimationFrame(paso);
      else previo.current = hasta;
    };
    id = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(id);
  }, [valor, dur]);
  return <span className="num">{valor == null ? "–" : formato(v)}</span>;
}

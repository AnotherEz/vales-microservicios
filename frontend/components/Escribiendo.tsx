"use client";
import { useEffect, useState } from "react";

interface Props {
  /** Texto fijo que se escribe una vez, letra por letra. */
  texto?: string;
  /** Palabras que se escriben y se borran en bucle. */
  palabras?: string[];
  /** Milisegundos por letra. */
  velocidad?: number;
  /** Espera antes de empezar. */
  inicio?: number;
}

/**
 * Efecto de máquina de escribir. Deja el espacio reservado (sin saltos de diseño), lo lee completo un lector de
 * pantalla y, con «reducir movimiento», muestra el texto entero sin animar.
 */
export function Escribiendo({ texto, palabras, velocidad = 45, inicio = 0 }: Props) {
  const [n, setN] = useState(0);
  const [i, setI] = useState(0);
  const [borrando, setBorrando] = useState(false);
  const [quieto, setQuieto] = useState(false);
  const [listo, setListo] = useState(false);

  useEffect(() => {
    setQuieto(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const t = setTimeout(() => setListo(true), inicio);
    return () => clearTimeout(t);
  }, [inicio]);

  const objetivo = texto ?? palabras?.[i % (palabras?.length || 1)] ?? "";

  useEffect(() => {
    if (!listo || quieto) return;
    let t: ReturnType<typeof setTimeout>;
    if (texto !== undefined) {
      if (n < texto.length) t = setTimeout(() => setN(n + 1), velocidad + Math.random() * 35);
    } else if (!borrando) {
      if (n < objetivo.length) t = setTimeout(() => setN(n + 1), velocidad + 20);
      else t = setTimeout(() => setBorrando(true), 1400);
    } else if (n > 0) t = setTimeout(() => setN(n - 1), velocidad / 2);
    else {
      setBorrando(false);
      setI((x) => x + 1);
    }
    return () => clearTimeout(t);
  }, [listo, quieto, n, borrando, objetivo, texto, velocidad]);

  const largo = texto ?? palabras?.reduce((a, b) => (b.length > a.length ? b : a), "") ?? "";
  const visible = quieto ? (texto ?? palabras?.[0] ?? "") : objetivo.slice(0, n);
  const terminado = texto !== undefined && n >= texto.length;
  return (
    <span className="escribiendo">
      <span className="sr-only">{texto ?? palabras?.join(", ")}</span>
      <span className="escribiendo-fantasma" aria-hidden>{largo}</span>
      <span className="escribiendo-real" aria-hidden>
        {visible}
        {!quieto && <i className={`caret${terminado ? " fin" : ""}`} />}
      </span>
    </span>
  );
}

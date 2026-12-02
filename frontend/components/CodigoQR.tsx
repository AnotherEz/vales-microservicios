"use client";
import { useEffect, useState } from "react";

const memo = new Map<string, string>();

/** QR firmado del vale, dibujado en el navegador como SVG (nítido a cualquier tamaño y al imprimir). */
export function CodigoQR({ codigo, tamano = 128 }: { codigo: string; tamano?: number }) {
  const [svg, setSvg] = useState<string | undefined>(memo.get(codigo));
  const [fallo, setFallo] = useState(false);

  useEffect(() => {
    if (memo.has(codigo)) return setSvg(memo.get(codigo));
    let vivo = true;
    setSvg(undefined);
    setFallo(false);
    (async () => {
      const r = await fetch(`/api/qr?codigo=${encodeURIComponent(codigo)}`, { credentials: "same-origin" });
      if (!r.ok) throw new Error("firma");
      const { contenido } = (await r.json()) as { contenido: string };
      const QR = await import("qrcode");
      const s = await QR.toString(contenido, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#2a1a1f", light: "#ffffff" } });
      memo.set(codigo, s);
      if (vivo) setSvg(s);
    })().catch(() => vivo && setFallo(true));
    return () => { vivo = false; };
  }, [codigo]);

  return (
    <div className="qr" style={{ width: tamano, height: tamano }} role="img" aria-label={`Código QR del vale ${codigo}`}>
      {svg ? <div className="qr-svg" dangerouslySetInnerHTML={{ __html: svg }} /> : fallo ? <span className="qr-nota">No se pudo generar el QR.</span> : <span className="skel" style={{ width: "100%", height: "100%", borderRadius: 4 }} />}
    </div>
  );
}

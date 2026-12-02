"use client";
import { Camera, Flashlight, FlashlightOff, ImageUp, TriangleAlert, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

/** Resultado de procesar una lectura: si se cierra el escáner o se muestra un aviso y se sigue escaneando. */
export type Veredicto = { cerrar: true } | { cerrar: false; aviso: string };

interface Detector { detect(fuente: CanvasImageSource): Promise<{ rawValue: string }[]> }
declare global {
  interface Window { BarcodeDetector?: new (o?: { formats: string[] }) => Detector }
}

/** Detector nativo del navegador (Chrome/Android). Si no admite los formatos pedidos, se queda con QR; en iPhone/Firefox no existe y se usa jsQR. */
function crearDetector(formatos: string[]): Detector | undefined {
  const B = typeof window !== "undefined" ? window.BarcodeDetector : undefined;
  if (!B) return undefined;
  try { return new B({ formats: formatos }); } catch { /* formato no admitido */ }
  try { return new B({ formats: ["qr_code"] }); } catch { return undefined; }
}

const MAX = 720; // lado mayor al que se reduce cada cuadro antes de analizarlo

/** Lee un QR de un cuadro de video o de una imagen. Usa el detector nativo si existe y jsQR si no. */
async function decodificar(fuente: HTMLVideoElement | HTMLImageElement, lienzo: HTMLCanvasElement, nativo?: Detector): Promise<string | null> {
  const w = fuente instanceof HTMLVideoElement ? fuente.videoWidth : fuente.naturalWidth;
  const h = fuente instanceof HTMLVideoElement ? fuente.videoHeight : fuente.naturalHeight;
  if (!w || !h) return null;
  if (nativo) {
    try {
      const r = await nativo.detect(fuente);
      if (r[0]?.rawValue) return r[0].rawValue;
    } catch { /* se prueba con jsQR */ }
  }
  const k = Math.min(1, MAX / Math.max(w, h));
  lienzo.width = Math.round(w * k);
  lienzo.height = Math.round(h * k);
  const c = lienzo.getContext("2d", { willReadFrequently: true });
  if (!c) return null;
  c.drawImage(fuente, 0, 0, lienzo.width, lienzo.height);
  const { default: jsQR } = await import("jsqr");
  const datos = c.getImageData(0, 0, lienzo.width, lienzo.height);
  return jsQR(datos.data, datos.width, datos.height, { inversionAttempts: "attemptBoth" })?.data ?? null;
}

function mensajeCamara(e: unknown): string {
  const n = e instanceof DOMException ? e.name : "";
  if (!navigator.mediaDevices?.getUserMedia) return "Este navegador solo abre la cámara en una página segura (https o localhost). Puedes subir una foto del QR o escribir el código.";
  if (n === "NotAllowedError") return "No diste permiso a la cámara. Actívalo en el candado de la barra de direcciones, o sube una foto del QR.";
  if (n === "NotFoundError" || n === "OverconstrainedError") return "No se encontró una cámara en este equipo. Puedes subir una foto del QR o escribir el código.";
  if (n === "NotReadableError") return "La cámara está siendo usada por otra aplicación. Ciérrala e inténtalo de nuevo.";
  return "No se pudo abrir la cámara. Puedes subir una foto del QR o escribir el código.";
}

export default function Escaner({ onLeer, onCerrar, titulo = "Escanear el QR del vale", ayuda = "Apunta la cámara al QR impreso en el vale. Se lee solo.", formatos = ["qr_code"] }: { onLeer: (texto: string) => Promise<Veredicto>; onCerrar: () => void; titulo?: string; ayuda?: string; formatos?: string[] }) {
  const dlg = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const lienzo = useRef<HTMLCanvasElement | null>(null);
  const [aviso, setAviso] = useState<string>();
  const [errorCamara, setErrorCamara] = useState<string>();
  const [activa, setActiva] = useState(false);
  const [lento, setLento] = useState(false);
  const [hayLinterna, setHayLinterna] = useState(false);
  const [linterna, setLinterna] = useState(false);
  const pista = useRef<MediaStreamTrack | undefined>(undefined);
  // El padre se vuelve a dibujar a menudo (la lista se renueva sola): sus funciones se leen por ref para que la cámara no se reinicie.
  const alLeer = useRef(onLeer);
  alLeer.current = onLeer;
  const alCerrar = useRef(onCerrar);
  alCerrar.current = onCerrar;
  // Evita repetir la misma lectura mientras el vale sigue frente a la cámara.
  const ultima = useRef({ texto: "", hasta: 0 });

  const procesar = useCallback(async (texto: string) => {
    const t = texto.trim();
    if (!t || (ultima.current.texto === t && ultima.current.hasta > Date.now())) return;
    ultima.current = { texto: t, hasta: Date.now() + 3000 };
    const v = await alLeer.current(t);
    navigator.vibrate?.(v.cerrar ? 60 : [50, 60, 50]); // confirmación táctil en el celular
    if (v.cerrar) alCerrar.current();
    else setAviso(v.aviso);
  }, []);

  async function alternarLinterna() {
    const p = pista.current;
    if (!p) return;
    try {
      await p.applyConstraints({ advanced: [{ torch: !linterna } as MediaTrackConstraintSet] });
      setLinterna(!linterna);
    } catch {
      setHayLinterna(false);
    }
  }

  useEffect(() => {
    dlg.current?.showModal();
  }, []);

  // Cámara: se abre al mostrar el escáner y se apaga siempre al cerrarlo.
  useEffect(() => {
    let parar = false;
    let flujo: MediaStream | undefined;
    let temporizador: ReturnType<typeof setTimeout> | undefined;
    const nativo = crearDetector(formatos);
    lienzo.current = document.createElement("canvas");

    async function iniciar() {
      try {
        flujo = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 } }, audio: false });
        if (parar) return flujo.getTracks().forEach((t) => t.stop());
        const el = video.current!;
        el.srcObject = flujo;
        await el.play();
        pista.current = flujo.getVideoTracks()[0];
        const caps = pista.current?.getCapabilities?.() as (MediaTrackCapabilities & { torch?: boolean }) | undefined;
        setHayLinterna(!!caps?.torch); // la linterna solo existe en algunos celulares
        setActiva(true);
        const ciclo = async () => {
          if (parar) return;
          // Con la pestaña en segundo plano no se gasta batería analizando cuadros.
          const texto = document.hidden ? null : await decodificar(el, lienzo.current!, nativo).catch(() => null);
          if (texto && !parar) await procesar(texto);
          if (!parar) temporizador = setTimeout(ciclo, 140);
        };
        ciclo();
      } catch (e) {
        if (!parar) setErrorCamara(mensajeCamara(e));
      }
    }
    iniciar();
    const aviso = setTimeout(() => setLento(true), 5000);
    return () => {
      parar = true;
      clearTimeout(aviso);
      if (temporizador) clearTimeout(temporizador);
      flujo?.getTracks().forEach((t) => t.stop());
      pista.current = undefined;
    };
  }, [procesar]);

  async function desdeFoto(f: File | undefined) {
    if (!f) return;
    setAviso(undefined);
    const url = URL.createObjectURL(f);
    try {
      const img = new Image();
      await new Promise<void>((ok, no) => { img.onload = () => ok(); img.onerror = () => no(); img.src = url; });
      const texto = await decodificar(img, document.createElement("canvas"), undefined);
      if (!texto) setAviso("No se encontró un QR en esa imagen. Acércalo y que se vea completo y nítido.");
      else await procesar(texto);
    } catch {
      setAviso("No se pudo abrir esa imagen.");
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  return (
    <dialog ref={dlg} className="escaner" aria-label={titulo} onClose={onCerrar} onClick={(e) => e.target === dlg.current && dlg.current?.close()}>
      <div className="sheet-head">
        <h2>{titulo}</h2>
        <button className="icon-btn" onClick={() => dlg.current?.close()} aria-label="Cerrar escáner"><X size={18} /></button>
      </div>
      <div className="escaner-cuerpo">
        <div className="visor" data-activa={activa}>
          <video ref={video} playsInline muted aria-hidden />
          {!errorCamara && <span className="marco" aria-hidden />}
          {!activa && !errorCamara && <span className="visor-msg"><Camera size={20} aria-hidden /> {lento ? "Esperando a la cámara… si el navegador pide permiso, acéptalo." : "Abriendo la cámara…"}</span>}
          {errorCamara && <span className="visor-msg"><TriangleAlert size={20} aria-hidden /> {errorCamara}</span>}
        </div>
        {aviso ? (
          <div className="callout warn" role="alert"><TriangleAlert size={16} aria-hidden /><div>{aviso}</div></div>
        ) : (
          <p className="muted" style={{ fontSize: 13 }}>{ayuda}</p>
        )}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {hayLinterna && (
            <button className="btn" onClick={alternarLinterna} aria-pressed={linterna}>
              {linterna ? <FlashlightOff size={15} aria-hidden /> : <Flashlight size={15} aria-hidden />} {linterna ? "Apagar linterna" : "Linterna"}
            </button>
          )}
          <label className="btn" style={{ cursor: "pointer" }}>
            <ImageUp size={15} aria-hidden /> Subir foto del QR
            <input type="file" accept="image/*" className="sr-only" onChange={(e) => { desdeFoto(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
        </div>
      </div>
    </dialog>
  );
}

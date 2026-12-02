/**
 * Contenido del QR de un vale: «CCVALE:<código>:<ticket>:<firma>».
 * El ticket de despacho lo asigna el sistema a partir del código del vale (el grifo está simulado), así un solo escaneo
 * llena el vale y el ticket. La firma es un HMAC-SHA256 de «código:ticket» con un secreto del servidor (QR_SECRETO) recortado a 10 hex. Así un QR inventado
 * a partir de un código adivinado no pasa, y el grifo sabe que lo que escanea lo imprimió este sistema.
 * El servicio de PDF calcula la misma firma (misma fórmula, mismo secreto), por eso el PDF y la pantalla coinciden.
 * Solo servidor.
 */
import { createHmac, timingSafeEqual } from "node:crypto";

const DEV = "combusticontrol-qr-desarrollo";
const secreto = () => process.env.QR_SECRETO || DEV;
export const qrSecretoInseguro = () => secreto() === DEV;

const PREFIJO = "CCVALE";
export const CODIGO = /^[A-Za-z0-9-]{1,20}$/;
// El ticket es opcional al leer: los PDF descargados antes solo traen código y firma.
const COMPLETO = new RegExp(`^${PREFIJO}:([A-Za-z0-9-]{1,20}):(?:([A-Za-z0-9-]{1,15}):)?([0-9a-f]{10})$`);

const firma = (datos: string) => createHmac("sha256", secreto()).update(datos).digest("hex").slice(0, 10);

/** Número de ticket de despacho de un vale: serie T001 y los últimos 8 caracteres del código. */
export const ticketDeVale = (codigo: string) => `T001-${codigo.replace(/[^A-Za-z0-9]/g, "").slice(-8)}`;

export const contenidoQr = (codigo: string) => {
  const ticket = ticketDeVale(codigo);
  return `${PREFIJO}:${codigo}:${ticket}:${firma(`${codigo}:${ticket}`)}`;
};

export type Lectura =
  | { ok: true; codigo: string; firmado: boolean; ticket?: string }
  | { ok: false; mensaje: string };

/** Lo que llega de la cámara o de un lector USB: un QR firmado o, al escribir a mano, el código solo. */
export function leerQr(texto: string): Lectura {
  const t = texto.trim();
  if (!t) return { ok: false, mensaje: "No se leyó ningún código." };
  if (t.toUpperCase().startsWith(PREFIJO + ":")) {
    const m = COMPLETO.exec(t);
    if (!m) return { ok: false, mensaje: "Ese QR de vale está incompleto o dañado. Vuelve a escanearlo." };
    const [, codigo, ticket, sello] = m;
    const esperada = Buffer.from(firma(ticket ? `${codigo}:${ticket}` : codigo));
    const recibida = Buffer.from(sello);
    if (esperada.length !== recibida.length || !timingSafeEqual(esperada, recibida))
      return { ok: false, mensaje: "Este QR no fue emitido por el sistema (la firma no coincide)." };
    return { ok: true, codigo, firmado: true, ticket: ticket ?? ticketDeVale(codigo) };
  }
  if (CODIGO.test(t)) return { ok: true, codigo: t, firmado: false };
  return { ok: false, mensaje: "Ese código no es de un vale de CombustiControl." };
}

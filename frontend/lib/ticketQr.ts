/**
 * Número de ticket a partir del QR (o código) que imprime el grifo en su comprobante.
 * Los comprobantes electrónicos peruanos (SUNAT) llevan un QR con campos separados por «|»:
 *   RUC emisor | tipo de comprobante | serie | número | IGV | total | fecha | tipo doc. cliente | n.º doc. cliente |
 * De ahí salen el ticket («serie-número», p. ej. T001-00000452), el RUC del grifo y el total, que sirven
 * para rellenar el campo y cruzar que el comprobante sea del grifo correcto y del monto esperado.
 * Si el QR/código no es de ese formato pero ya es un número de ticket válido, se usa tal cual.
 */

/** El mismo formato que valida el servicio de atención. */
export const ticketOk = (s: string) => /^[A-Za-z0-9][A-Za-z0-9 _\-/]{0,14}$/.test(s.trim());

export interface LecturaTicket {
  ticket: string;
  /** RUC del emisor, si el QR lo trae. */
  ruc?: string;
  /** Importe total del comprobante, si el QR lo trae. */
  total?: number;
}

export function leerTicketQr(texto: string): LecturaTicket | null {
  const t = texto.trim();
  if (!t) return null;
  if (t.includes("|")) {
    const c = t.split("|").map((s) => s.trim());
    if (c.length < 7 || !/^\d{11}$/.test(c[0]) || !/^[A-Za-z0-9]{3,4}$/.test(c[2]) || !/^\d{1,8}$/.test(c[3])) return null;
    const serie = c[2].toUpperCase();
    let ticket = `${serie}-${c[3]}`;
    if (ticket.length > 15) ticket = `${serie}-${c[3].replace(/^0+(?=\d)/, "")}`; // el campo admite 15 caracteres
    if (!ticketOk(ticket)) return null;
    const total = Number(c[5].replace(",", "."));
    return { ticket, ruc: c[0], ...(Number.isFinite(total) && total > 0 ? { total } : {}) };
  }
  return ticketOk(t) ? { ticket: t.toUpperCase() } : null;
}

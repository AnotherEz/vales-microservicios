const LOCALE = "es-PE";

export const soles = (n: number | null | undefined) =>
  n == null ? "—" : new Intl.NumberFormat(LOCALE, { style: "currency", currency: "PEN", minimumFractionDigits: 2 }).format(n);

export const numero = (n: number | null | undefined, dec = 2) =>
  n == null ? "—" : new Intl.NumberFormat(LOCALE, { minimumFractionDigits: dec, maximumFractionDigits: dec }).format(n);

export const entero = (n: number | null | undefined) =>
  n == null ? "—" : new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 }).format(n);

const parse = (v: string | null | undefined) => {
  if (!v) return null;
  // Los servicios devuelven fechas sin zona ("2026-11-23T16:51:35") o con offset.
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
};

export const fecha = (v: string | null | undefined) => {
  const d = parse(v);
  return d ? new Intl.DateTimeFormat(LOCALE, { day: "2-digit", month: "short", year: "numeric" }).format(d).replace(/\./g, "") : "—";
};

export const fechaHora = (v: string | null | undefined) => {
  const d = parse(v);
  if (!d) return "—";
  return new Intl.DateTimeFormat(LOCALE, { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })
    .format(d)
    .replace(/\./g, "");
};

export const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "setiembre", "octubre", "noviembre", "diciembre"];

/** Los nombres de localidad vienen con espacios al inicio ("  CASTILLA"). */
export const limpio = (s: string | null | undefined) => (s ?? "").trim();

const SIGLAS = new Set(["SAC", "SRL", "SA", "EIRL", "SCRL", "SAA", "SCR", "LTDA", "RUC", "DNI", "GL", "M3", "UTP", "SRLTDA"]);

/** Nombres propios en mayúsculas ("GRIFO VIGMA SRL.") → "Grifo Vigma SRL." respetando siglas y abreviaturas con puntos. */
const MENORES = new Set(["de", "del", "la", "las", "los", "y", "e"]);

export const titulo = (s: string | null | undefined) =>
  limpio(s)
    .split(/(\s+)/)
    .map((tok, i) => {
      if (!tok.trim()) return tok;
      if (i > 0 && MENORES.has(tok.toLowerCase())) return tok.toLowerCase();
      const nucleo = tok.replace(/[.,;:()]+$/g, "").replace(/^[(]+/, "");
      if (/\./.test(nucleo) || SIGLAS.has(nucleo.toUpperCase()) || /\d/.test(nucleo)) return tok.toUpperCase();
      return tok.toLowerCase().replace(/(^|[\-(/])([a-záéíóúñ])/g, (_, a: string, b: string) => a + b.toUpperCase());
    })
    .join("");

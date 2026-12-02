/** Un solo punto de salida hacia los microservicios (vía el proxy /svc/<servicio> de next.config.mjs). */

export type ServicioId = "anular" | "emision" | "autorizar" | "atencion" | "factura" | "pdf" | "api" | "consulta";

export const base = (s: ServicioId) => `/svc/${s}`;

export class ApiError extends Error {
  status: number;
  detalles: string[];
  constructor(message: string, status: number, detalles: string[] = []) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.detalles = detalles;
  }
}

const POR_ESTADO: Record<number, string> = {
  400: "La solicitud no es válida.",
  401: "Tu sesión no está iniciada o venció.",
  403: "No tienes permiso para esta acción.",
  404: "No se encontró lo que buscabas.",
  409: "La operación no se puede realizar con el estado actual del vale.",
  500: "El servicio tuvo un problema. Inténtalo de nuevo.",
  502: "No se pudo contactar con el servicio. ¿Está encendido?",
  503: "El servicio no está disponible.",
  504: "El servicio tardó demasiado en responder.",
};

async function leerError(res: Response): Promise<ApiError> {
  let cuerpo: unknown = null;
  try {
    cuerpo = await res.clone().json();
  } catch {
    /* sin JSON */
  }
  const o = (cuerpo ?? {}) as Record<string, unknown>;
  const detalles = Array.isArray(o.detalles) ? (o.detalles as string[]) : [];
  const texto =
    (typeof o.mensaje === "string" && o.mensaje) ||
    (typeof o.message === "string" && o.message) ||
    (typeof o.detail === "string" && o.detail) ||
    (typeof o.error === "string" && detalles.length === 0 && o.error !== "Bad Request" && o.error) ||
    (detalles.length ? detalles.map(limpiarDetalle).join(" · ") : "") ||
    POR_ESTADO[res.status] ||
    `Error ${res.status}`;
  return new ApiError(texto, res.status, detalles.map(limpiarDetalle));
}

/** "motivo: Indica el motivo (mínimo 5 caracteres)" → "Indica el motivo (mínimo 5 caracteres)" */
const limpiarDetalle = (d: string) => d.replace(/^[a-zA-Z_.\[\]0-9]+:\s*/, "");

export async function http<T>(url: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const { json, headers, ...resto } = init;
  const h = new Headers(headers);
  if (json !== undefined) h.set("Content-Type", "application/json");
  h.set("Accept", "application/json");
  let res: Response;
  try {
    res = await fetch(url, {
      ...resto,
      headers: h,
      body: json !== undefined ? JSON.stringify(json) : resto.body,
      credentials: "same-origin",
      cache: "no-store",
    });
  } catch {
    throw new ApiError("No hay conexión con el servidor.", 0);
  }
  if (!res.ok) {
    const err = await leerError(res);
    // Sesión de la app vencida (no la del login propio de un servicio): volver a ingresar.
    if (res.status === 401 && typeof window !== "undefined" && !location.pathname.startsWith("/login")) {
      const esSesion = await res.clone().json().then((j) => j?.codigo === "SESION").catch(() => false);
      if (esSesion) location.assign(`/login?siguiente=${encodeURIComponent(location.pathname)}&vencida=1`);
    }
    throw err;
  }
  if (res.status === 204) return undefined as T;
  const tipo = res.headers.get("content-type") ?? "";
  if (!tipo.includes("json")) return undefined as T;
  return (await res.json()) as T;
}

export const qs = (params: Record<string, string | number | null | undefined | boolean>) => {
  const u = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== "" && v != null && v !== false) u.set(k, String(v));
  const s = u.toString();
  return s ? `?${s}` : "";
};

export const urlPdf = (codigo: string) => `${base("pdf")}/api/vales/${encodeURIComponent(codigo)}/pdf`;

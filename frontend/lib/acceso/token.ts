/** Sesión firmada (HMAC-SHA256) con Web Crypto: sirve en el middleware (Edge) y en las rutas (Node). */
export interface Sesion {
  /** Correo (Supabase) o usuario local. */
  u: string;
  /** Rol: admin, emisor, jefatura, operador, facturacion, consulta. */
  r: string;
  /** Zonal de la jefatura (app_metadata.zonal de Supabase), p. ej. "piura". Opcional. */
  z?: string;
  /** Expiración (segundos desde epoch). */
  exp: number;
}

export const COOKIE = "vales_sesion";
export const DURACION = 60 * 60 * 10; // 10 horas

const DEV = "vales-desarrollo-no-usar-en-produccion";
const secreto = () => process.env.ACCESO_SECRETO || process.env.ACCESO_TOKEN || DEV;
export const secretoInseguro = () => secreto() === DEV;

const enc = new TextEncoder();
const b64 = (b: ArrayBuffer | Uint8Array) => {
  const a = b instanceof Uint8Array ? b : new Uint8Array(b);
  let s = "";
  a.forEach((x) => (s += String.fromCharCode(x)));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const deb64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

const llave = () => crypto.subtle.importKey("raw", enc.encode(secreto()), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);

export async function firmar(s: Omit<Sesion, "exp">): Promise<string> {
  const cuerpo = b64(enc.encode(JSON.stringify({ ...s, exp: Math.floor(Date.now() / 1000) + DURACION })));
  const firma = await crypto.subtle.sign("HMAC", await llave(), enc.encode(cuerpo));
  return `${cuerpo}.${b64(firma)}`;
}

export async function verificar(token: string | undefined | null): Promise<Sesion | null> {
  if (!token) return null;
  const [cuerpo, firma] = token.split(".");
  if (!cuerpo || !firma) return null;
  try {
    const ok = await crypto.subtle.verify("HMAC", await llave(), deb64(firma), enc.encode(cuerpo));
    if (!ok) return null;
    const s = JSON.parse(new TextDecoder().decode(deb64(cuerpo))) as Sesion;
    return s.exp > Date.now() / 1000 && typeof s.u === "string" && typeof s.r === "string" ? s : null;
  } catch {
    return null;
  }
}

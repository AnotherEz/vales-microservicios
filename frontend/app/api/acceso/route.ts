import { NextRequest } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { COOKIE, DURACION, firmar } from "@/lib/acceso/token";
import { rolValido, type Rol } from "@/lib/acceso/permisos";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const SUPABASE_URL = () => (process.env.SUPABASE_URL ?? "").replace(/\/$/, "");
const SUPABASE_KEY = () => process.env.SUPABASE_PUBLISHABLE_KEY ?? process.env.SUPABASE_ANON_KEY ?? "";
const conSupabase = () => !!SUPABASE_URL() && !!SUPABASE_KEY();

/* ---- freno a la fuerza bruta: 5 fallos por usuario+IP → 10 minutos de bloqueo ---- */
const intentos = new Map<string, { n: number; hasta: number }>();
const MAX = 5;
const BLOQUEO = 10 * 60_000;
const clave = (req: NextRequest, u: string) => `${req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local"}|${u.toLowerCase()}`;
function bloqueado(k: string) {
  const x = intentos.get(k);
  if (!x) return 0;
  if (x.hasta && x.hasta > Date.now()) return Math.ceil((x.hasta - Date.now()) / 60_000);
  if (x.hasta) intentos.delete(k);
  return 0;
}
function fallo(k: string) {
  const x = intentos.get(k) ?? { n: 0, hasta: 0 };
  x.n += 1;
  if (x.n >= MAX) { x.hasta = Date.now() + BLOQUEO; x.n = 0; }
  intentos.set(k, x);
  if (intentos.size > 5000) intentos.clear();
}

const igual = (a: string, b: string) => {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

type Usuario = { u: string; r: Rol; z?: string };
type Resultado = { ok: true; usuario: Usuario } | { ok: false; motivo: "credenciales" | "servicio" | "bloqueo" | "sinconfirmar"; minutos?: number };

async function conSupabaseAuth(correo: string, clave_: string): Promise<Resultado> {
  try {
    const r = await fetch(`${SUPABASE_URL()}/auth/v1/token?grant_type=password`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY() },
      body: JSON.stringify({ email: correo, password: clave_ }),
      signal: AbortSignal.timeout(10_000),
      cache: "no-store",
    });
    if (r.status === 400 || r.status === 401 || r.status === 422) {
      const e = (await r.json().catch(() => ({}))) as { error_code?: string; msg?: string };
      return { ok: false, motivo: e.error_code === "email_not_confirmed" || /not confirmed/i.test(e.msg ?? "") ? "sinconfirmar" : "credenciales" };
    }
    if (!r.ok) return { ok: false, motivo: "servicio" };
    const d = (await r.json()) as { user?: { email?: string; app_metadata?: { rol?: string; zonal?: string }; user_metadata?: { rol?: string } } };
    // El rol sale de app_metadata (solo editable por el administrador de Supabase); sin rol = administrador de la demo.
    const rol = d.user?.app_metadata?.rol ?? d.user?.user_metadata?.rol ?? "admin";
    const zonal = String(d.user?.app_metadata?.zonal ?? "").toLowerCase();
    return { ok: true, usuario: { u: d.user?.email ?? correo, r: rolValido(rol) ? rol : "consulta", ...(/^[a-z_]{3,20}$/.test(zonal) ? { z: zonal } : {}) } };
  } catch {
    return { ok: false, motivo: "servicio" };
  }
}

function local(usuario: string, clave_: string): Resultado {
  const U = process.env.ACCESO_USUARIO ?? "profesor";
  const C = process.env.ACCESO_CLAVE ?? "vales2026";
  const R = process.env.ACCESO_ROL ?? "admin";
  return igual(usuario, U) && igual(clave_, C) ? { ok: true, usuario: { u: U, r: rolValido(R) ? R : "consulta" } } : { ok: false, motivo: "credenciales" };
}

const ir = (donde: string, cookie?: string) => {
  const h = new Headers({ Location: donde });
  if (cookie) h.append("Set-Cookie", cookie);
  return new Response(null, { status: 303, headers: h });
};
const seguro = (req: NextRequest) => (req.headers.get("x-forwarded-proto") ?? req.nextUrl.protocol.replace(":", "")) === "https";
const aLogin = (error: string, siguiente = "") => ir(`/login?error=${error}${siguiente ? `&siguiente=${encodeURIComponent(siguiente)}` : ""}`);
/** Solo rutas internas: evita redirecciones a sitios ajenos. */
const rutaInterna = (s: string) => (/^\/[A-Za-z0-9\-_/]*$/.test(s) && !s.startsWith("//") ? s : "/");

export async function POST(req: NextRequest) {
  const f = await req.formData();
  const usuario = String(f.get("usuario") ?? "").trim();
  const pass = String(f.get("clave") ?? "");
  const siguiente = rutaInterna(String(f.get("siguiente") ?? "/"));
  if (!usuario || !pass || usuario.length > 120 || pass.length > 200) return aLogin("vacio", siguiente);

  const k = clave(req, usuario);
  if (bloqueado(k)) return aLogin("bloqueo", siguiente);

  let res: Resultado;
  if (conSupabase()) {
    res = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(usuario) ? await conSupabaseAuth(usuario, pass) : { ok: false, motivo: "credenciales" };
  } else {
    res = local(usuario, pass);
  }
  if (!res.ok) {
    if (res.motivo === "credenciales") fallo(k);
    return aLogin(res.motivo === "servicio" || res.motivo === "sinconfirmar" ? res.motivo : "credenciales", siguiente);
  }
  intentos.delete(k);
  const token = await firmar(res.usuario);
  const cookie = `${COOKIE}=${token}; Path=/; Max-Age=${DURACION}; HttpOnly; SameSite=Lax${seguro(req) ? "; Secure" : ""}`;
  return ir(siguiente, cookie);
}

export async function GET() {
  return ir("/login", `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax`);
}

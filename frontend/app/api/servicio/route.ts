/**
 * Conecta a la persona ya autenticada (Supabase) con los servicios que llevan sesión propia
 * (autorizar y atención). Nadie vuelve a escribir usuario y contraseña: el servidor abre la
 * sesión del servicio con una cuenta de servicio y entrega la cookie a este mismo sitio.
 *
 * Cuentas (variables de entorno; en desarrollo hay valores de demostración):
 *   AUTORIZAR_USUARIO / AUTORIZAR_CLAVE   (si faltan: demo.jefe.<zonal> / demo, con la zonal de Supabase o «piura»)
 *   AUTORIZAR_ADMIN_USUARIO / AUTORIZAR_ADMIN_CLAVE   cuenta con rol de jefe en todas las zonales, para el rol admin (si faltan: demo.admin / demo)
 *   ATENCION_USUARIO  / ATENCION_CLAVE    (si faltan: operador / demo1234)
 *   ATENCION_ADMIN_USUARIO / ATENCION_ADMIN_CLAVE     cuenta que atiende todos los grifos, para el rol admin (si faltan: admin / demo1234)
 * El admin no queda limitado a una zonal ni a un grifo: usa las cuentas «admin» de cada servicio.
 */
import type { NextRequest } from "next/server";
import { COOKIE, verificar } from "@/lib/acceso/token";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const SERVICIOS = {
  autorizar: { env: "SVC_AUTORIZAR", defecto: "http://127.0.0.1:8103", roles: ["admin", "jefatura"], comprobar: "/api/aplicacion" },
  atencion: { env: "SVC_ATENCION", defecto: "http://127.0.0.1:8104", roles: ["admin", "operador"], comprobar: "/api/sesion" },
} as const;
type Id = keyof typeof SERVICIOS;

const cookiesDe = (r: Response) => (r.headers.getSetCookie?.() ?? []).map((c) => c.split(";")[0]);
const fusionar = (jar: Map<string, string>, nuevas: string[]) => nuevas.forEach((c) => jar.set(c.slice(0, c.indexOf("=")), c));
const cabeceraCookie = (jar: Map<string, string>) => [...jar.values()].join("; ");

function cuenta(id: Id, zonal?: string, rol?: string) {
  const prod = process.env.NODE_ENV === "production";
  if (rol === "admin") {
    const e = id === "autorizar" ? "AUTORIZAR_ADMIN" : "ATENCION_ADMIN";
    const u = process.env[`${e}_USUARIO`] ?? (prod ? "" : id === "autorizar" ? "demo.admin" : "admin");
    const c = process.env[`${e}_CLAVE`] ?? (prod ? "" : id === "autorizar" ? "demo" : "demo1234");
    return u && c ? { usuario: u, clave: c } : null;
  }
  if (id === "autorizar") {
    const u = process.env.AUTORIZAR_USUARIO ?? (prod ? "" : `demo.jefe.${zonal || "piura"}`);
    const c = process.env.AUTORIZAR_CLAVE ?? (prod ? "" : "demo");
    return u && c ? { usuario: u, clave: c } : null;
  }
  const u = process.env.ATENCION_USUARIO ?? (prod ? "" : "operador");
  const c = process.env.ATENCION_CLAVE ?? (prod ? "" : "demo1234");
  return u && c ? { usuario: u, clave: c } : null;
}

export async function POST(req: NextRequest) {
  const sesion = await verificar(req.cookies.get(COOKIE)?.value);
  if (!sesion) return Response.json({ mensaje: "Tu sesión no está iniciada o venció.", codigo: "SESION" }, { status: 401 });

  const { servicio } = (await req.json().catch(() => ({}))) as { servicio?: string };
  if (servicio !== "autorizar" && servicio !== "atencion") return Response.json({ mensaje: "Servicio desconocido." }, { status: 400 });
  const def = SERVICIOS[servicio];
  if (!(def.roles as readonly string[]).includes(sesion.r)) return Response.json({ mensaje: "Tu rol no permite esta operación." }, { status: 403 });

  const cred = cuenta(servicio, sesion.z, sesion.r);
  if (!cred) return Response.json({ mensaje: "Falta configurar la cuenta de este servicio en el servidor." }, { status: 503 });

  const raiz = (process.env[def.env] ?? def.defecto).replace(/\/$/, "");
  const jar = new Map<string, string>();
  try {
    // 1) token CSRF del servicio (y su cookie de sesión anónima)
    const a = await fetch(`${raiz}/api/csrf`, { cache: "no-store", signal: AbortSignal.timeout(8000) });
    if (!a.ok) throw new Error("csrf");
    fusionar(jar, cookiesDe(a));
    const t = (await a.json()) as { token: string };
    // 2) inicio de sesión del servicio
    const l = await fetch(`${raiz}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", Cookie: cabeceraCookie(jar) },
      body: new URLSearchParams({ username: cred.usuario, password: cred.clave, _csrf: t.token }),
      redirect: "manual",
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (l.status >= 500) throw new Error("login");
    fusionar(jar, cookiesDe(l));
    // 3) comprobar que quedó la sesión
    const c = await fetch(`${raiz}${def.comprobar}`, { headers: { Cookie: cabeceraCookie(jar) }, cache: "no-store", signal: AbortSignal.timeout(8000) });
    if (!c.ok) return Response.json({ mensaje: "El servicio rechazó la cuenta configurada para este sistema." }, { status: 502 });
  } catch {
    return Response.json({ mensaje: "No se pudo contactar con el servicio." }, { status: 502 });
  }

  const h = new Headers({ "Cache-Control": "no-store", "Content-Type": "application/json" });
  const seguro = (req.headers.get("x-forwarded-proto") ?? req.nextUrl.protocol.replace(":", "")) === "https";
  jar.forEach((c) => h.append("Set-Cookie", `${c}; Path=/; HttpOnly; SameSite=Lax${seguro ? "; Secure" : ""}`));
  return new Response(JSON.stringify({ ok: true }), { status: 200, headers: h });
}

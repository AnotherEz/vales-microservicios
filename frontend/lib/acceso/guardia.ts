import type { NextRequest } from "next/server";
import { COOKIE, verificar, type Sesion } from "./token";
import { DETALLE_ROL, rolValido, type Rol } from "./permisos";
import { ErrorAdmin, type Cambios, type UsuarioCuenta } from "./supabase-admin";

/** Solo el administrador entra a la gestión de usuarios (el middleware no mira el rol en /api). */
export async function exigirAdmin(req: NextRequest): Promise<Sesion> {
  const s = await verificar(req.cookies.get(COOKIE)?.value);
  if (!s) throw new ErrorAdmin("Tu sesión no está iniciada o venció.", 401);
  if (s.r !== "admin") throw new ErrorAdmin("Solo el administrador puede gestionar usuarios.", 403);
  return s;
}

export const respuestaError = (e: unknown) => {
  if (e instanceof ErrorAdmin) return Response.json({ mensaje: e.message }, { status: e.estado });
  return Response.json({ mensaje: "No se pudo completar la operación." }, { status: 500 });
};

const CORREO = /^[^@\s]{1,64}@[^@\s]+\.[^@\s]{2,}$/;
const ZONAL = /^[a-z_]{3,20}$/;

/** Valida y normaliza lo que llega del formulario. `crear` exige correo, rol y contraseña. */
export function validar(b: Record<string, unknown>, crear: boolean) {
  const errores: Record<string, string> = {};
  const out: Cambios & { correo?: string } = {};

  if (crear) {
    const correo = String(b.correo ?? "").trim().toLowerCase();
    if (!CORREO.test(correo) || correo.length > 120) errores.correo = "Escribe un correo válido.";
    else out.correo = correo;
  }
  if (b.nombre !== undefined || crear) {
    const n = String(b.nombre ?? "").trim();
    if (n.length > 80) errores.nombre = "Máximo 80 caracteres.";
    else out.nombre = n;
  }
  if (b.rol !== undefined || crear) {
    if (!rolValido(b.rol)) errores.rol = "Elige un rol.";
    else out.rol = b.rol as Rol;
  }
  const rol = out.rol ?? (rolValido(b.rol) ? (b.rol as Rol) : undefined);
  if (rol && DETALLE_ROL[rol].zonal) {
    const z = String(b.zonal ?? "").trim().toLowerCase();
    if (b.zonal !== undefined || crear) {
      if (!ZONAL.test(z)) errores.zonal = "Elige la zonal de la jefatura.";
      else out.zonal = z;
    }
  } else if (rol) {
    out.zonal = null; // solo la jefatura lleva zonal
  }
  if (b.clave !== undefined && String(b.clave) !== "") {
    const c = String(b.clave);
    if (c.length < 8) errores.clave = "Mínimo 8 caracteres.";
    else if (c.length > 72) errores.clave = "Máximo 72 caracteres.";
    else out.clave = c;
  } else if (crear) errores.clave = "Escribe o genera una contraseña temporal.";
  if (b.activo !== undefined) out.activo = !!b.activo;
  return { errores, datos: out };
}

/** Cuentas que hoy pueden administrar: rol admin, o sin rol (compatibilidad con cuentas viejas). */
export const esAdminEfectivo = (u: UsuarioCuenta) => u.activo && (u.rol === "admin" || u.rol === null);

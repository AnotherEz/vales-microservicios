import { ApiError, base, http } from "./api";
import type { ContextoAutorizar } from "./types";

/**
 * autorizar y atención usan sesión de servidor + token CSRF (Spring Security).
 * Se entra con el formulario de cada servicio; el proxy deja las cookies en este mismo sitio.
 */
interface Csrf { header?: string; headerName?: string; token: string }

async function csrf(servicio: "autorizar" | "atencion"): Promise<{ cabecera: string; token: string }> {
  const c = await http<Csrf>(`${base(servicio)}/api/csrf`);
  return { cabecera: c.header ?? c.headerName ?? "X-CSRF-TOKEN", token: c.token };
}

async function entrar(servicio: "autorizar" | "atencion", usuario: string, clave: string) {
  const { token } = await csrf(servicio);
  const cuerpo = new URLSearchParams({ username: usuario, password: clave, _csrf: token });
  let res: Response;
  try {
    // redirect:"manual": autorizar responde 302 hacia su propia página; solo nos importa si quedó la sesión.
    res = await fetch(`${base(servicio)}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: cuerpo,
      credentials: "same-origin",
      redirect: "manual",
    });
  } catch {
    throw new ApiError("No hay conexión con el servidor.", 0);
  }
  if (res.status >= 500) throw new ApiError("El servicio de acceso no respondió.", res.status);
}

export async function loginAutorizar(usuario: string, clave: string): Promise<ContextoAutorizar> {
  await entrar("autorizar", usuario, clave);
  try {
    return await contextoAutorizar();
  } catch (e) {
    if (e instanceof ApiError && (e.status === 401 || e.status === 403 || e.status === 0 || e.status === 404))
      throw new ApiError("Usuario o contraseña incorrectos.", 401);
    throw e;
  }
}

export const contextoAutorizar = () => http<ContextoAutorizar>(`${base("autorizar")}/api/aplicacion`);

export async function autorizarVales(ids: string[]): Promise<ContextoAutorizar> {
  const { cabecera, token } = await csrf("autorizar");
  return http<ContextoAutorizar>(`${base("autorizar")}/api/vales/autorizacion`, {
    method: "POST",
    headers: { [cabecera]: token },
    json: { vales: ids.map((i) => Number(i)) },
  });
}

export async function salirAutorizar() {
  const { token } = await csrf("autorizar");
  await fetch(`${base("autorizar")}/logout`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ _csrf: token }),
    credentials: "same-origin",
    redirect: "manual",
  });
}

/* ---------- atención ---------- */
export async function loginAtencion(usuario: string, clave: string) {
  await entrar("atencion", usuario, clave);
  try {
    await http(`${base("atencion")}/api/sesion`);
  } catch (e) {
    if (e instanceof ApiError && e.status !== 500) throw new ApiError("Usuario o contraseña incorrectos.", 401);
    throw e;
  }
}

export const sesionAtencion = () => http<{ ruc: string; usuario: string; demo: boolean }>(`${base("atencion")}/api/sesion`);

export async function postAtencion<T>(ruta: string, json: unknown): Promise<T> {
  const { cabecera, token } = await csrf("atencion");
  return http<T>(`${base("atencion")}${ruta}`, { method: "POST", headers: { [cabecera]: token }, json });
}

export async function salirAtencion() {
  const { cabecera, token } = await csrf("atencion");
  await fetch(`${base("atencion")}/logout`, { method: "POST", headers: { [cabecera]: token }, credentials: "same-origin" });
}

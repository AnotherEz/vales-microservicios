import { ApiError, base, http } from "./api";
import type { ContextoAutorizar } from "./types";

/**
 * autorizar y atención usan sesión de servidor + token CSRF (Spring Security).
 * La sesión de cada servicio la abre el servidor (ver conectarServicio y /api/servicio); el proxy deja las cookies en este mismo sitio.
 */
interface Csrf { header?: string; headerName?: string; token: string }

async function csrf(servicio: "autorizar" | "atencion"): Promise<{ cabecera: string; token: string }> {
  const c = await http<Csrf>(`${base(servicio)}/api/csrf`);
  return { cabecera: c.header ?? c.headerName ?? "X-CSRF-TOKEN", token: c.token };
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
export const sesionAtencion = () => http<{ ruc: string; usuario: string; demo: boolean }>(`${base("atencion")}/api/sesion`);

export async function postAtencion<T>(ruta: string, json: unknown): Promise<T> {
  const { cabecera, token } = await csrf("atencion");
  return http<T>(`${base("atencion")}${ruta}`, { method: "POST", headers: { [cabecera]: token }, json });
}

export async function salirAtencion() {
  const { cabecera, token } = await csrf("atencion");
  await fetch(`${base("atencion")}/logout`, { method: "POST", headers: { [cabecera]: token }, credentials: "same-origin" });
}

/**
 * Abre, desde el servidor, la sesión propia del servicio (autorizar o atención) con la cuenta de servicio.
 * La persona ya ingresó con Supabase; no vuelve a escribir usuario y contraseña.
 */
export async function conectarServicio(servicio: "autorizar" | "atencion"): Promise<void> {
  await http<{ ok: boolean }>("/api/servicio", { method: "POST", json: { servicio } });
}

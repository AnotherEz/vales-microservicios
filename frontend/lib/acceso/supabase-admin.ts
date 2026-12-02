/**
 * Administración de usuarios con la API de administración de Supabase Auth (solo servidor).
 * Cada persona es una cuenta de Supabase; su rol y su zonal viven en app_metadata, que solo puede
 * cambiar quien tiene la clave de servicio (por eso nunca llega al navegador).
 *
 * Variable: SUPABASE_SERVICE_ROLE_KEY = la llave secreta del proyecto (Project Settings › API Keys › «Llaves secretas»,
 * empieza con sb_secret_; en proyectos viejos, la clave service_role en formato JWT). Sin ella la pantalla
 * de usuarios explica cómo configurarla y no permite cambios.
 */
import { rolValido, type Rol } from "./permisos";

const URL_ = () => (process.env.SUPABASE_URL ?? "").replace(/\/$/, "");
const CLAVE = () => process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
export const adminConfigurado = () => !!URL_() && !!CLAVE();

export interface UsuarioCuenta {
  id: string;
  correo: string;
  nombre: string;
  /** Rol asignado; null si la cuenta no tiene ninguno (hoy entra como administrador por compatibilidad). */
  rol: Rol | null;
  zonal: string | null;
  activo: boolean;
  creado: string | null;
  ultimoIngreso: string | null;
}

export class ErrorAdmin extends Error {
  constructor(mensaje: string, public estado: number) {
    super(mensaje);
  }
}

interface FilaSupabase {
  id: string;
  email?: string;
  created_at?: string;
  last_sign_in_at?: string | null;
  banned_until?: string | null;
  app_metadata?: { rol?: string; zonal?: string };
  user_metadata?: { nombre?: string };
}

const aCuenta = (u: FilaSupabase): UsuarioCuenta => {
  const rol = u.app_metadata?.rol;
  const baja = u.banned_until ? new Date(u.banned_until).getTime() > Date.now() : false;
  return {
    id: u.id,
    correo: u.email ?? "",
    nombre: u.user_metadata?.nombre ?? "",
    rol: rolValido(rol) ? rol : null,
    zonal: u.app_metadata?.zonal ? String(u.app_metadata.zonal) : null,
    activo: !baja,
    creado: u.created_at ?? null,
    ultimoIngreso: u.last_sign_in_at ?? null,
  };
};

async function llamar<T>(ruta: string, init: RequestInit = {}): Promise<T> {
  if (!adminConfigurado()) throw new ErrorAdmin("Falta configurar SUPABASE_SERVICE_ROLE_KEY en el servidor.", 503);
  let r: Response;
  try {
    r = await fetch(`${URL_()}/auth/v1/admin${ruta}`, {
      ...init,
      // Las llaves nuevas (sb_secret_…) no son JWT: van solo en apikey. La clave service_role clásica (JWT) también como Bearer.
      headers: { "Content-Type": "application/json", apikey: CLAVE(), ...(CLAVE().startsWith("sb_") ? {} : { Authorization: `Bearer ${CLAVE()}` }), ...init.headers },
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw new ErrorAdmin("No se pudo contactar con Supabase.", 502);
  }
  if (!r.ok) {
    const e = (await r.json().catch(() => ({}))) as { msg?: string; message?: string; error_code?: string };
    const texto = e.msg ?? e.message ?? "";
    if (r.status === 401 || r.status === 403) throw new ErrorAdmin("Supabase rechazó la clave de servicio. Revisa SUPABASE_SERVICE_ROLE_KEY.", 502);
    if (e.error_code === "email_exists" || /already (been )?registered/i.test(texto)) throw new ErrorAdmin("Ya existe una cuenta con ese correo.", 409);
    if (e.error_code === "weak_password" || /password/i.test(texto)) throw new ErrorAdmin("La contraseña no cumple los requisitos de Supabase (mínimo 8 caracteres, mejor con letras y números).", 422);
    if (r.status === 404) throw new ErrorAdmin("Esa cuenta ya no existe.", 404);
    throw new ErrorAdmin(texto || "Supabase no pudo completar la operación.", r.status >= 500 ? 502 : 400);
  }
  return (r.status === 204 ? undefined : await r.json().catch(() => undefined)) as T;
}

export async function listarUsuarios(): Promise<UsuarioCuenta[]> {
  const todos: UsuarioCuenta[] = [];
  for (let pagina = 1; pagina <= 20; pagina++) {
    const d = await llamar<{ users?: FilaSupabase[] }>(`/users?page=${pagina}&per_page=200`);
    const filas = d.users ?? [];
    todos.push(...filas.map(aCuenta));
    if (filas.length < 200) break;
  }
  return todos.sort((a, b) => a.correo.localeCompare(b.correo));
}

export async function obtenerUsuario(id: string): Promise<UsuarioCuenta> {
  return aCuenta(await llamar<FilaSupabase>(`/users/${encodeURIComponent(id)}`));
}

export interface DatosUsuario { correo: string; nombre: string; rol: Rol; zonal?: string; clave: string }

export async function crearUsuario(d: DatosUsuario): Promise<UsuarioCuenta> {
  const u = await llamar<FilaSupabase>("/users", {
    method: "POST",
    body: JSON.stringify({
      email: d.correo,
      password: d.clave,
      email_confirm: true, // la cuenta nace confirmada: quien la crea entrega la contraseña temporal
      app_metadata: { rol: d.rol, ...(d.zonal ? { zonal: d.zonal } : {}) },
      user_metadata: { nombre: d.nombre },
    }),
  });
  return aCuenta(u);
}

export interface Cambios { nombre?: string; rol?: Rol; zonal?: string | null; clave?: string; activo?: boolean }

export async function actualizarUsuario(id: string, c: Cambios): Promise<UsuarioCuenta> {
  const cuerpo: Record<string, unknown> = {};
  if (c.clave) cuerpo.password = c.clave;
  if (c.nombre !== undefined) cuerpo.user_metadata = { nombre: c.nombre };
  if (c.rol !== undefined || c.zonal !== undefined) {
    // app_metadata se fusiona campo a campo; null borra la zonal.
    cuerpo.app_metadata = { ...(c.rol !== undefined ? { rol: c.rol } : {}), ...(c.zonal !== undefined ? { zonal: c.zonal } : {}) };
  }
  if (c.activo !== undefined) cuerpo.ban_duration = c.activo ? "none" : "876000h";
  return aCuenta(await llamar<FilaSupabase>(`/users/${encodeURIComponent(id)}`, { method: "PUT", body: JSON.stringify(cuerpo) }));
}

export async function eliminarUsuario(id: string): Promise<void> {
  await llamar<void>(`/users/${encodeURIComponent(id)}`, { method: "DELETE" });
}

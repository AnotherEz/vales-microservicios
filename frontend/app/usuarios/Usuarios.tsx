"use client";
import { Check, Crown, Eye, FilePlus2, Fuel, KeyRound, type LucideIcon, MapPin, Plus, Receipt, ShieldCheck, Shuffle, UserCog } from "lucide-react";
import { type CSSProperties, useMemo, useState } from "react";
import { toast } from "sonner";
import { ApiError, base, http } from "@/lib/api";
import { DETALLE_ROL, MODULOS, permisoEn, ROLES, type Rol } from "@/lib/acceso/permisos";
import type { UsuarioCuenta } from "@/lib/acceso/supabase-admin";
import { fecha, titulo } from "@/lib/format";
import { useConsulta } from "@/lib/hooks";
import { ConfirmButton } from "@/components/ConfirmButton";
import { Callout, Empty, ErrorState, Field, PageHead, Skeleton, Spinner } from "@/components/ui";

const slug = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, "_");
const generar = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789"[b % 54]).join("");
const ORDEN_ROLES = Object.keys(ROLES) as Rol[];
const ICONO_ROL: Record<Rol, LucideIcon> = { admin: Crown, emisor: FilePlus2, jefatura: ShieldCheck, operador: Fuel, facturacion: Receipt, consulta: Eye };
/** Tono propio de cada rol (matiz OKLCH): se reconoce de un vistazo en las fichas. */
const TONO_ROL: Record<Rol, number> = { admin: 19, emisor: 255, jefatura: 305, operador: 70, facturacion: 155, consulta: 230 };
const PASOS_ROL = [
  { ruta: "/emitir", texto: "Emitir" },
  { ruta: "/autorizar", texto: "Autorizar" },
  { ruta: "/atender", texto: "Atender" },
  { ruta: "/facturar", texto: "Facturar" },
  { ruta: "/anular", texto: "Anular" },
];
const CONSULTA_ROL: Record<string, string> = { "/": "Panel", "/vales": "Vales", "/documentos": "Documentos", "/gastos": "Gastos" };
const SISTEMA_ROL: Record<string, string> = { "/servicios": "Estado de servicios", "/usuarios": "Usuarios y roles" };

function FichaRol({ rol }: { rol: Rol }) {
  const Icono = ICONO_ROL[rol];
  const modulo = (ruta: string) => MODULOS.find((m) => m.ruta === ruta)!;
  const actua = (ruta: string) => permisoEn(rol, modulo(ruta)) === "actua";
  const ve = Object.keys(CONSULTA_ROL).filter((r) => permisoEn(rol, modulo(r)));
  const sistema = Object.keys(SISTEMA_ROL).filter((r) => permisoEn(rol, modulo(r)));
  const pasos = PASOS_ROL.filter((p) => actua(p.ruta)).length;
  return (
    <article className="rol-ficha" style={{ "--h": TONO_ROL[rol] } as CSSProperties}>
      <header>
        <span className="rol-ico" aria-hidden><Icono size={20} /></span>
        <div>
          <h3>{ROLES[rol]}</h3>
          <span className="rol-meta">{DETALLE_ROL[rol].zonal ? <><MapPin size={12} aria-hidden /> Una zonal</> : pasos === 0 ? "Solo lectura" : `${pasos} ${pasos === 1 ? "paso" : "pasos"} del recorrido`}</span>
        </div>
      </header>
      <p>{DETALLE_ROL[rol].resumen}</p>
      <ol className="rol-ruta" aria-label="Pasos del recorrido en los que actúa">
        {PASOS_ROL.map((p) => {
          const on = actua(p.ruta);
          return (
            <li key={p.ruta} data-on={on} aria-label={`${p.texto}: ${on ? "puede actuar" : "no actúa"}`}>
              <i aria-hidden>{on && <Check size={11} strokeWidth={3} />}</i>
              <span>{p.texto}</span>
            </li>
          );
        })}
      </ol>
      <footer>
        <span className="rol-lbl">Consulta</span>
        {ve.map((r) => <span key={r} className="rol-chip">{CONSULTA_ROL[r]}</span>)}
        {sistema.length > 0 && <span className="rol-lbl" style={{ flexBasis: "100%", marginTop: 4 }}>Administra</span>}
        {sistema.map((r) => <span key={r} className="rol-chip sis">{SISTEMA_ROL[r]}</span>)}
      </footer>
    </article>
  );
}
interface Form { id?: string; correo: string; nombre: string; rol: Rol; zonal: string; clave: string }
const VACIO: Form = { correo: "", nombre: "", rol: "consulta", zonal: "", clave: "" };

export function Usuarios() {
  const lista = useConsulta(() => http<{ configurado: boolean; yo: string; usuarios: UsuarioCuenta[] }>("/api/usuarios"), []);
  const zonales = useConsulta(() => http<{ zonales: { codigo: string; descripcion: string }[] }>(`${base("emision")}/api/emision/catalogos`).then((c) => c.zonales).catch(() => []), []);
  const [f, setF] = useState<Form>();
  const [enviando, setEnviando] = useState(false);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [entrega, setEntrega] = useState<{ correo: string; clave: string }>();
  const [q, setQ] = useState("");

  const usuarios = lista.data?.usuarios ?? [];
  const visibles = useMemo(() => usuarios.filter((u) => !q.trim() || `${u.correo} ${u.nombre}`.toLowerCase().includes(q.trim().toLowerCase())), [usuarios, q]);

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    if (!f) return;
    setEnviando(true);
    setErrores({});
    try {
      const cuerpo = { correo: f.correo, nombre: f.nombre, rol: f.rol, zonal: f.zonal, clave: f.clave || undefined };
      if (f.id) await http(`/api/usuarios/${f.id}`, { method: "PATCH", json: cuerpo });
      else await http("/api/usuarios", { method: "POST", json: cuerpo });
      toast.success(f.id ? "Cambios guardados" : "Usuario creado");
      if (!f.id || f.clave) setEntrega({ correo: f.correo, clave: f.clave });
      setF(undefined);
      lista.recargar();
    } catch (err) {
      const d = err as ApiError & { errores?: Record<string, string> };
      setErrores((d as unknown as { cuerpo?: { errores?: Record<string, string> } }).cuerpo?.errores ?? {});
      toast.error("No se guardó", { description: err instanceof Error ? err.message : undefined });
    } finally {
      setEnviando(false);
    }
  }

  async function cambiar(u: UsuarioCuenta, json: object, ok: string) {
    try {
      await http(`/api/usuarios/${u.id}`, { method: "PATCH", json });
      toast.success(ok);
      lista.recargar();
    } catch (err) {
      toast.error("No se pudo", { description: err instanceof Error ? err.message : undefined });
    }
  }
  async function eliminar(u: UsuarioCuenta) {
    try {
      await http(`/api/usuarios/${u.id}`, { method: "DELETE" });
      toast.success("Usuario eliminado");
      lista.recargar();
    } catch (err) {
      toast.error("No se pudo eliminar", { description: err instanceof Error ? err.message : undefined });
    }
  }

  return (
    <>
      <PageHead titulo="Usuarios y roles" texto="Crea cuentas y decide qué puede hacer cada persona según su rol. Los cambios de rol se aplican la próxima vez que ingrese.">
        {lista.data?.configurado && !f && <button className="btn primary" onClick={() => { setEntrega(undefined); setF({ ...VACIO, clave: generar() }); }}><Plus size={16} aria-hidden /> Nuevo usuario</button>}
      </PageHead>
      <div className="stack" style={{ maxWidth: 980 }}>
        {lista.data && !lista.data.configurado && (
          <Callout tono="warn" icono={<KeyRound size={16} aria-hidden />}>
            <b>Falta la clave de administración de Supabase.</b> Cópiala de Supabase › Project Settings › API Keys › <b>Llaves secretas</b> (la <span className="mono">sb_secret_…</span>, con el ojo la ves) y ponla en el servidor como <span className="mono">SUPABASE_SERVICE_ROLE_KEY</span> (archivo <span className="mono">.env.local</span>); reinicia el frontend. Es secreta: nunca va en el navegador.
          </Callout>
        )}
        {entrega && (
          <Callout tono="ok">
            <b>Entrega estos datos a la persona (se muestran una sola vez):</b> {entrega.correo} · contraseña temporal <span className="mono">{entrega.clave}</span>
          </Callout>
        )}

        {f && (
          <form className="panel" onSubmit={guardar} noValidate>
            <div className="panel-head"><h2>{f.id ? "Editar usuario" : "Nuevo usuario"}</h2></div>
            <div className="panel-body stack">
              <div className="grid-form">
                <Field label="Correo *" htmlFor="u-correo" error={errores.correo}><input id="u-correo" className="input" type="email" value={f.correo} disabled={!!f.id} onChange={(e) => setF({ ...f, correo: e.target.value })} autoComplete="off" /></Field>
                <Field label="Nombre" htmlFor="u-nombre" error={errores.nombre}><input id="u-nombre" className="input" value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} /></Field>
                <Field label="Rol *" htmlFor="u-rol" error={errores.rol} hint={DETALLE_ROL[f.rol].resumen}>
                  <select id="u-rol" className="select" value={f.rol} onChange={(e) => setF({ ...f, rol: e.target.value as Rol })}>
                    {ORDEN_ROLES.map((r) => <option key={r} value={r}>{ROLES[r]}</option>)}
                  </select>
                </Field>
                {DETALLE_ROL[f.rol].zonal && (
                  <Field label="Zonal *" htmlFor="u-zonal" error={errores.zonal} hint="Solo verá y autorizará los vales de esta zonal.">
                    <select id="u-zonal" className="select" value={f.zonal} onChange={(e) => setF({ ...f, zonal: e.target.value })}>
                      <option value="">Elige la zonal</option>
                      {zonales.data?.map((z) => <option key={z.codigo} value={slug(z.descripcion)}>{titulo(z.descripcion)}</option>)}
                    </select>
                  </Field>
                )}
                <Field label={f.id ? "Nueva contraseña (opcional)" : "Contraseña temporal *"} htmlFor="u-clave" error={errores.clave} hint="Mínimo 8 caracteres. La persona puede cambiarla después.">
                  <div className="row" style={{ gap: 8 }}>
                    <input id="u-clave" className="input mono" value={f.clave} onChange={(e) => setF({ ...f, clave: e.target.value })} autoComplete="off" />
                    <button type="button" className="btn" onClick={() => setF({ ...f, clave: generar() })}><Shuffle size={15} aria-hidden /> Generar</button>
                  </div>
                </Field>
              </div>
              <div className="row">
                <button className="btn primary" type="submit" disabled={enviando}>{enviando ? <Spinner /> : <UserCog size={16} aria-hidden />} {f.id ? "Guardar cambios" : "Crear usuario"}</button>
                <button className="btn ghost" type="button" onClick={() => { setF(undefined); setErrores({}); }}>Cancelar</button>
              </div>
            </div>
          </form>
        )}

        <section className="panel" aria-labelledby="h-us">
          <div className="panel-head"><h2 id="h-us">Cuentas</h2><span className="sub num">{usuarios.length}</span></div>
          <div className="toolbar"><input className="input" style={{ maxWidth: 320 }} type="search" placeholder="Buscar por correo o nombre" aria-label="Buscar usuario" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          {lista.error ? <ErrorState error={lista.error} onRetry={lista.recargar} servicio="Usuarios" /> : !lista.data ? <Skeleton filas={4} /> : visibles.length === 0 ? (
            <Empty icono={<UserCog size={20} />} titulo={q ? "Ningún usuario coincide" : lista.data?.configurado ? "Aún no hay usuarios" : "Lista no disponible"} texto={q ? "Prueba con otro correo." : lista.data?.configurado ? "Crea el primero con «Nuevo usuario»." : "Configura la clave de administración de Supabase (aviso de arriba) para ver y crear cuentas."} />
          ) : (
            <div className="table-wrap">
              <table className="t rt">
                <thead><tr><th>Usuario</th><th>Rol</th><th>Último ingreso</th><th /></tr></thead>
                <tbody>
                  {visibles.map((u) => (
                    <tr key={u.id}>
                      <td>{u.correo}{u.nombre && <span className="sub">{u.nombre}</span>}</td>
                      <td>{u.rol ? ROLES[u.rol] : "Administrador (sin rol asignado)"}{u.zonal && <span className="sub">Zonal {titulo(u.zonal.replace("_", " "))}</span>}{!u.activo && <span className="sub">Suspendido</span>}</td>
                      <td className="num">{u.ultimoIngreso ? fecha(u.ultimoIngreso) : "Nunca"}</td>
                      <td className="row-actions">
                        <button className="btn sm" onClick={() => { setEntrega(undefined); setF({ id: u.id, correo: u.correo, nombre: u.nombre, rol: u.rol ?? "admin", zonal: u.zonal ?? "", clave: "" }); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Editar</button>
                        <ConfirmButton className="btn sm" confirmar={u.activo ? "Sí, suspender" : "Sí, activar"} onConfirm={() => cambiar(u, { activo: !u.activo }, u.activo ? "Usuario suspendido" : "Usuario activado")}>{u.activo ? "Suspender" : "Activar"}</ConfirmButton>
                        <ConfirmButton confirmar="Sí, eliminar" onConfirm={() => eliminar(u)}>Eliminar</ConfirmButton>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section aria-labelledby="h-mx" className="stack" style={{ gap: 14 }}>
          <div>
            <h2 id="h-mx" style={{ fontSize: 18 }}>Qué puede hacer cada rol</h2>
            <p className="muted" style={{ marginTop: 4, fontSize: 14 }}>Los pasos encendidos son los del recorrido del vale en los que ese rol puede actuar.</p>
          </div>
          <div className="roles-grid">
            {ORDEN_ROLES.map((r) => <FichaRol key={r} rol={r} />)}
          </div>
        </section>
      </div>
    </>
  );
}

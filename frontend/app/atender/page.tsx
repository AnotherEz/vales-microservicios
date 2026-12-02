"use client";
import { Fuel, LogOut, Search } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { ApiError, base, http, qs } from "@/lib/api";
import { fecha, numero, soles, titulo } from "@/lib/format";
import { useConsulta, useRetraso } from "@/lib/hooks";
import { avisarCambio } from "@/lib/resumen";
import { loginAtencion, postAtencion, salirAtencion, sesionAtencion } from "@/lib/sesion";
import type { PaginaAtencion, ValeAtencion } from "@/lib/types";
import { LoginServicio } from "@/components/LoginServicio";
import { useTicket } from "@/components/Ticket";
import { Empty, ErrorState, PageHead, Skeleton, Spinner } from "@/components/ui";

type Sesion = { ruc: string; usuario: string; demo: boolean };
interface Linea { cantidad: string; precio: string; ticket: string }

const num = (s: string) => Number(s.replace(",", "."));
const decimalOk = (s: string) => /^\d{1,10}([.,]\d{1,2})?$/.test(s.trim()) && num(s) > 0;
const ticketOk = (s: string) => /^[A-Za-z0-9][A-Za-z0-9 _\-/]{0,14}$/.test(s.trim());

function errorLinea(v: ValeAtencion, l: Linea): Partial<Record<keyof Linea, string>> {
  const e: Partial<Record<keyof Linea, string>> = {};
  if (!decimalOk(l.cantidad)) e.cantidad = "Número mayor que 0, con hasta 2 decimales.";
  else if (num(l.cantidad) > v.cantidadEmitida) e.cantidad = `No puede superar lo emitido (${numero(v.cantidadEmitida)} gal).`;
  if (!decimalOk(l.precio)) e.precio = "Número mayor que 0, con hasta 2 decimales.";
  if (!l.ticket.trim()) e.ticket = "Escribe el número del ticket del grifo.";
  else if (!ticketOk(l.ticket)) e.ticket = "Hasta 15 caracteres: letras, números, espacio, - _ /";
  return e;
}

export default function Atender() {
  const [sesion, setSesion] = useState<Sesion | null>();
  const [errorSesion, setErrorSesion] = useState<ApiError>();

  const cargarSesion = useCallback(() => {
    setErrorSesion(undefined);
    sesionAtencion()
      .then((s) => setSesion(s ?? null))
      .catch((e: ApiError) => (e.status === 401 || e.status === 403 ? setSesion(null) : setErrorSesion(e)));
  }, []);
  useEffect(cargarSesion, [cargarSesion]);

  return (
    <>
      <PageHead titulo="Atender en el grifo" texto="El operador registra el combustible realmente entregado contra cada vale autorizado." />
      {errorSesion ? (
        <div className="panel"><ErrorState error={errorSesion} onRetry={cargarSesion} servicio="Atención" /></div>
      ) : sesion === undefined ? (
        <div className="panel"><Skeleton filas={4} columnas="24px 1.4fr 1fr .5fr" /></div>
      ) : sesion === null ? (
        <LoginServicio
          titulo="Ingreso del grifo"
          texto="Cada operador ve solo los vales de su grifo."
          demos={[{ usuario: "operador", clave: "demo1234" }]}
          onEntrar={async (u, c) => { await loginAtencion(u, c); setSesion(await sesionAtencion()); }}
        />
      ) : (
        <Atencion sesion={sesion} onSalir={async () => { await salirAtencion().catch(() => {}); setSesion(null); }} onExpirada={() => setSesion(null)} />
      )}
    </>
  );
}

function Atencion({ sesion, onSalir, onExpirada }: { sesion: Sesion; onSalir: () => void; onExpirada: () => void }) {
  const { abrir } = useTicket();
  const [vista, setVista] = useState<1 | 2>(1);
  const [texto, setTexto] = useState("");
  const [zonal, setZonal] = useState("");
  const q = useRetraso(texto.trim());
  const [lineas, setLineas] = useState<Record<string, Linea>>({});
  const [intento, setIntento] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [confirmando, setConfirmando] = useState(false);

  const zonales = useConsulta(() => http<{ codigo: string; nombre: string }[]>(`${base("atencion")}/api/zonales`), []);
  const lista = useConsulta(
    () => http<PaginaAtencion>(`${base("atencion")}/api/vales${qs({ estado: vista, q, zonal, pagina: 0, tamanio: 50 })}`),
    [vista, q, zonal],
  );
  const resumen = useConsulta(() => http<{ total: number; autorizados: number; consumidos: number; importe: number }>(`${base("atencion")}/api/resumen`), []);

  const items = lista.data?.items ?? [];
  const elegidos = useMemo(() => items.filter((v) => lineas[v.codigoVale]), [items, lineas]);
  const todoValido = elegidos.every((v) => Object.keys(errorLinea(v, lineas[v.codigoVale])).length === 0);
  const total = elegidos.reduce((s, v) => {
    const l = lineas[v.codigoVale];
    return s + (decimalOk(l.cantidad) && decimalOk(l.precio) ? num(l.cantidad) * num(l.precio) : 0);
  }, 0);

  function alternar(v: ValeAtencion) {
    setConfirmando(false);
    setLineas((p) => {
      const n = { ...p };
      if (n[v.codigoVale]) delete n[v.codigoVale];
      else n[v.codigoVale] = { cantidad: String(v.cantidadEmitida).replace(".", ","), precio: String(v.precioReferencial).replace(".", ","), ticket: "" };
      return n;
    });
  }
  const editar = (codigo: string, campo: keyof Linea, valor: string) => {
    setConfirmando(false);
    setLineas((p) => ({ ...p, [codigo]: { ...p[codigo], [campo]: valor } }));
  };

  function pedirConfirmacion() {
    setIntento(true);
    if (!todoValido) {
      toast.error("Revisa los campos marcados");
      setTimeout(() => document.querySelector<HTMLElement>("[aria-invalid='true']")?.focus(), 0);
      return;
    }
    setConfirmando(true);
  }

  async function registrar() {
    setEnviando(true);
    try {
      await postAtencion("/api/atenciones", {
        vales: elegidos.map((v) => ({
          codigoVale: v.codigoVale,
          cantidadConsumida: num(lineas[v.codigoVale].cantidad),
          precioReal: num(lineas[v.codigoVale].precio),
          ticket: lineas[v.codigoVale].ticket.trim(),
        })),
      });
      toast.success(elegidos.length === 1 ? "Atención registrada" : `${elegidos.length} atenciones registradas`, { description: `Importe total ${soles(total)}. Ya se puede facturar.` });
      setLineas({});
      setIntento(false);
      setConfirmando(false);
      lista.recargar();
      resumen.recargar();
      avisarCambio();
    } catch (e) {
      if (e instanceof ApiError && (e.status === 401 || e.status === 403)) return onExpirada();
      toast.error("No se registró", { description: e instanceof Error ? e.message : undefined });
      setConfirmando(false);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="stack">
      <div className="session-bar">
        <span className="dot" aria-hidden />
        <span><b style={{ fontWeight: 500 }}>{sesion.usuario}</b> · RUC <span className="mono">{sesion.ruc}</span></span>
        {resumen.data && <span className="muted num" style={{ marginLeft: "auto" }}>{resumen.data.autorizados} por atender · {resumen.data.consumidos} atendidos · {soles(resumen.data.importe)}</span>}
        <button className="btn ghost sm" style={resumen.data ? undefined : { marginLeft: "auto" }} onClick={onSalir}><LogOut size={14} aria-hidden /> Salir</button>
      </div>

      <section className="panel" aria-label="Vales del grifo">
        <div className="toolbar">
          <div className="chips" role="group" aria-label="Vista">
            <button className="chip" aria-pressed={vista === 1} onClick={() => { setVista(1); setLineas({}); }}>Por atender</button>
            <button className="chip" aria-pressed={vista === 2} onClick={() => { setVista(2); setLineas({}); }}>Atendidos</button>
          </div>
          <div className="field grow" style={{ marginLeft: "auto", maxWidth: 320 }}>
            <label className="sr-only" htmlFor="q-at">Buscar</label>
            <div className="input-icon"><Search size={16} aria-hidden /><input id="q-at" type="search" className="input" placeholder="Código, placa o trabajador" value={texto} onChange={(e) => setTexto(e.target.value)} autoComplete="off" /></div>
          </div>
          <div className="field" style={{ minWidth: 150 }}>
            <label className="sr-only" htmlFor="z-at">Zonal</label>
            <select id="z-at" className="select" value={zonal} onChange={(e) => setZonal(e.target.value)}>
              <option value="">Todas las zonales</option>
              {zonales.data?.map((z) => <option key={z.codigo} value={z.codigo}>{titulo(z.nombre)}</option>)}
            </select>
          </div>
        </div>

        {lista.error ? (
          <ErrorState error={lista.error} onRetry={lista.recargar} servicio="Atención" />
        ) : !lista.data ? (
          <Skeleton filas={5} columnas="24px 1.4fr 1fr .5fr" />
        ) : items.length === 0 ? (
          <Empty icono={<Fuel size={20} />} titulo={vista === 1 ? "Nada por atender" : "Aún no hay atenciones"} texto={vista === 1 ? "Cuando la jefatura autorice vales de tu grifo aparecerán aquí." : "Las atenciones que registres quedarán en esta lista."} />
        ) : (
          <div className="pick" style={{ opacity: lista.actualizando ? 0.6 : 1 }}>
            {items.map((v) => {
              const l = lineas[v.codigoVale];
              const err = l && intento ? errorLinea(v, l) : {};
              const imp = l && decimalOk(l.cantidad) && decimalOk(l.precio) ? num(l.cantidad) * num(l.precio) : null;
              return (
                <div key={v.codigoVale} className="pick-row" data-sel={!!l} style={vista === 2 ? { gridTemplateColumns: "minmax(0,1fr) auto", cursor: "default" } : undefined} onClick={vista === 1 ? () => alternar(v) : undefined}>
                  {vista === 1 && <span className="check"><input type="checkbox" checked={!!l} onChange={() => alternar(v)} onClick={(e) => e.stopPropagation()} aria-label={`Elegir vale ${v.codigoVale}`} /></span>}
                  <div className="mid">
                    <div className="code"><button className="row-btn mono" onClick={(e) => { e.stopPropagation(); abrir(v.codigoVale); }}>{v.codigoVale}</button></div>
                    <div className="desc">{titulo(v.trabajador)} · {v.placa ?? "sin placa"}{v.tipoVehiculo && ` · ${titulo(v.tipoVehiculo)}`} · {titulo(v.zonal)}</div>
                  </div>
                  <div className="amt">
                    {vista === 2 ? <><b>{soles(v.importe)}</b><span>{numero(v.cantidadConsumida)} gal × {soles(v.precioReal)} · {v.ticket}</span></> : <><b>{numero(v.cantidadEmitida)} gal</b><span>{soles(v.precioReferencial)} ref. · {fecha(v.fechaEmision)}</span></>}
                  </div>
                  {l && (
                    <div className="ver" onClick={(e) => e.stopPropagation()} style={{ paddingTop: 8 }}>
                      <div className="grid-form" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 12 }}>
                        <div className="field">
                          <label htmlFor={`c-${v.codigoVale}`}>Galones entregados</label>
                          <input id={`c-${v.codigoVale}`} className="input num" inputMode="decimal" value={l.cantidad} aria-invalid={!!err.cantidad} onChange={(e) => editar(v.codigoVale, "cantidad", e.target.value)} />
                          {err.cantidad && <span className="err">{err.cantidad}</span>}
                        </div>
                        <div className="field">
                          <label htmlFor={`p-${v.codigoVale}`}>Precio real (S/ por galón)</label>
                          <input id={`p-${v.codigoVale}`} className="input num" inputMode="decimal" value={l.precio} aria-invalid={!!err.precio} onChange={(e) => editar(v.codigoVale, "precio", e.target.value)} />
                          {err.precio && <span className="err">{err.precio}</span>}
                        </div>
                        <div className="field">
                          <label htmlFor={`t-${v.codigoVale}`}>Ticket del grifo</label>
                          <input id={`t-${v.codigoVale}`} className="input code" value={l.ticket} aria-invalid={!!err.ticket} onChange={(e) => editar(v.codigoVale, "ticket", e.target.value)} placeholder="T001-00452" autoComplete="off" />
                          {err.ticket && <span className="err">{err.ticket}</span>}
                        </div>
                      </div>
                      <p className="muted num" style={{ marginTop: 8, fontSize: 13 }}>Importe: <b style={{ color: "var(--ink)", fontWeight: 600 }}>{soles(imp)}</b></p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {elegidos.length > 0 && (
        <div className="dock" role="region" aria-label="Registrar atenciones">
          <div className="grow">
            {confirmando ? <>¿Registrar <b>{elegidos.length}</b> {elegidos.length === 1 ? "atención" : "atenciones"} por <b>{soles(total)}</b>? No se puede deshacer.</> : <><b>{elegidos.length}</b> {elegidos.length === 1 ? "vale" : "vales"} · {soles(total)}</>}
          </div>
          {confirmando ? (
            <>
              <button className="btn ghost" onClick={() => setConfirmando(false)} disabled={enviando}>Volver</button>
              <button className="btn primary" onClick={registrar} disabled={enviando}>{enviando ? <Spinner /> : <Fuel size={16} aria-hidden />} Sí, registrar</button>
            </>
          ) : (
            <>
              <button className="btn ghost" onClick={() => { setLineas({}); setIntento(false); }}>Quitar</button>
              <button className="btn primary" onClick={pedirConfirmacion}><Fuel size={16} aria-hidden /> Registrar</button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

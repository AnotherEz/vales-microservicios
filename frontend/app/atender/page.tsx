"use client";
import { Fuel, QrCode, RefreshCw, Search } from "lucide-react";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { ApiError, base, http, qs } from "@/lib/api";
import { fecha, numero, soles, titulo } from "@/lib/format";
import { useConsulta, useRetraso } from "@/lib/hooks";
import { coincide } from "@/lib/indice";
import { avisarCambio } from "@/lib/resumen";
import { leerTicketQr, ticketOk } from "@/lib/ticketQr";
import { conectarServicio, postAtencion, salirAtencion, sesionAtencion } from "@/lib/sesion";
import type { PaginaAtencion, Vale, ValeAtencion } from "@/lib/types";
import type { Veredicto } from "@/components/Escaner";
import { AlcanceNota, Recorrido } from "@/components/Recorrido";
import { useTicket } from "@/components/Ticket";
import { Empty, ErrorState, PageHead, Resaltar, Skeleton, Spinner } from "@/components/ui";

// La cámara y el lector de QR solo se descargan al abrir el escáner.
const Escaner = dynamic(() => import("@/components/Escaner"), { ssr: false });
/** Lo que un lector USB «teclea» al leer un QR de vale completo: se reconoce sin pulsar Enter. */
const QR_COMPLETO = /^CCVALE:[A-Za-z0-9-]{1,20}:(?:[A-Za-z0-9-]{1,15}:)?[0-9a-f]{10}$/i;

type Sesion = { ruc: string; usuario: string; demo: boolean; todos?: boolean };
interface Linea { cantidad: string; precio: string; ticket: string }

const num = (s: string) => Number(s.replace(",", "."));
const decimalOk = (s: string) => /^\d{1,12}([.,]\d{1,2})?$/.test(s.trim()) && num(s) > 0;

function errorLinea(v: ValeAtencion, l: Linea): Partial<Record<keyof Linea, string>> {
  const e: Partial<Record<keyof Linea, string>> = {};
  if (!decimalOk(l.cantidad)) e.cantidad = "Número mayor que 0, con hasta 2 decimales.";
  else if (num(l.cantidad) > v.cantidadEmitida) e.cantidad = `No puede superar lo emitido (${numero(v.cantidadEmitida)} gal).`;
  if (!decimalOk(l.precio)) e.precio = "Número mayor que 0, con hasta 2 decimales.";
  if (!l.ticket.trim()) e.ticket = "Escribe el número del ticket del grifo.";
  else if (!ticketOk(l.ticket)) e.ticket = "Hasta 15 caracteres: letras, números, espacio, - _ /";
  return e;
}

/** Última sesión del grifo vista en esta pestaña (se pinta al instante y se confirma en segundo plano). */
let memoSesion: Sesion | undefined;

export default function Atender() {
  const [sesion, setSesion] = useState<Sesion | null | undefined>(memoSesion);
  const [errorSesion, setErrorSesion] = useState<ApiError>();

  // Un solo ingreso: si el servicio no tiene sesión, se abre solo con la cuenta de servicio.
  const cargarSesion = useCallback(() => {
    setErrorSesion(undefined);
    if (!memoSesion) setSesion(undefined);
    sesionAtencion()
      .catch(async (e: ApiError) => {
        if (e.status !== 401 && e.status !== 403) throw e;
        await conectarServicio("atencion");
        return sesionAtencion();
      })
      .then((s) => { memoSesion = s ?? undefined; setSesion(s ?? null); })
      .catch((e: ApiError) => setErrorSesion(e));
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
        <div className="panel"><ErrorState error={new ApiError("No se pudo abrir la sesión del grifo.", 401)} onRetry={cargarSesion} servicio="Atención" /></div>
      ) : (
        <Atencion sesion={sesion} onSalir={async () => { await salirAtencion().catch(() => {}); memoSesion = undefined; cargarSesion(); }} onExpirada={cargarSesion} />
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
  // Se traen los vales del grifo y se filtra en cada tecla; solo si hay demasiados se consulta al servidor.
  const [parcial, setParcial] = useState(false);
  const lista = useConsulta(
    () => http<PaginaAtencion>(`${base("atencion")}/api/vales${qs({ estado: vista, q: parcial ? q : "", zonal, pagina: 0, tamanio: 100 })}`).then((r) => (setParcial(r.total > r.items.length), r)),
    [vista, zonal, parcial ? q : ""],
  );
  const resumen = useConsulta(() => http<{ total: number; autorizados: number; consumidos: number; importe: number }>(`${base("atencion")}/api/resumen`), []);

  const busca = texto.trim();
  const todos = lista.data?.items ?? [];
  const items = useMemo(() => (parcial || !busca ? todos : todos.filter((v) => coincide([v.codigoVale, v.trabajador, v.placa, v.tipoVehiculo, v.zonal, v.localidad, v.ticket], busca))), [todos, parcial, busca]);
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

  // ---- QR: se verifica la firma, se consulta el vale y se deja listo para atender (o se explica por qué no) ----
  const [escaneando, setEscaneando] = useState(false);
  const [porElegir, setPorElegir] = useState<{ codigo: string; ticket: string }>();

  async function leerQR(texto: string): Promise<Veredicto> {
    const l = await http<{ ok: boolean; codigo?: string; ticket?: string; mensaje?: string }>("/api/qr", { method: "POST", json: { texto } }).catch((e: Error) => ({ ok: false, codigo: undefined, ticket: undefined, mensaje: e.message }));
    if (!l.ok || !l.codigo) return { cerrar: false, aviso: l.mensaje ?? "No se pudo verificar el QR." };
    const c = l.codigo;
    let v: Vale;
    try {
      v = await http<Vale>(`${base("api")}/api/vales/${encodeURIComponent(c)}`);
    } catch (e) {
      return { cerrar: false, aviso: e instanceof ApiError && e.status === 404 ? `No existe un vale con el código ${c}.` : e instanceof Error ? e.message : "No se pudo consultar el vale." };
    }
    if (v.estadoVale === 1 && (sesion.todos || v.codProveedor === sesion.ruc)) {
      setVista(1);
      setZonal("");
      setTexto("");
      setPorElegir({ codigo: c, ticket: l.ticket ?? "" });
      toast.success(`Vale ${c} listo para atender`, { description: `${titulo(v.trabajador)} · ${numero(v.cantidadEmitida)} gal. ${l.ticket ? `Ticket ${l.ticket}. Revisa y registra.` : "Escribe el ticket del grifo."}` });
      return { cerrar: true };
    }
    const aviso =
      v.estadoVale === 0 ? `El vale ${c} todavía no está autorizado: la jefatura de ${titulo(v.zonal)} debe autorizarlo antes de atenderlo.`
      : v.estadoVale === 1 ? `El vale ${c} está autorizado, pero es del grifo ${titulo(v.proveedor)}, no de este.`
      : v.estadoVale === 4 ? `El vale ${c} está anulado${v.fechaAnulacion ? ` desde el ${fecha(v.fechaAnulacion)}` : ""}.`
      : `El vale ${c} ya se atendió${v.fechaConsumo ? ` el ${fecha(v.fechaConsumo)}` : ""}${v.ticket ? ` (ticket ${v.ticket})` : ""}${v.estadoVale === 3 ? " y ya está facturado" : ""}. No se puede atender dos veces.`;
    return { cerrar: false, aviso };
  }

  // Cuando la lista ya trae el vale escaneado, se marca con todo lleno y el cursor queda en «Registrar».
  useEffect(() => {
    if (!porElegir || vista !== 1 || lista.actualizando) return;
    const v = todos.find((x) => x.codigoVale === porElegir.codigo);
    if (!v) {
      if (lista.data && parcial && !texto) setTexto(porElegir.codigo); // lista muy larga: se busca en el servidor
      return;
    }
    setConfirmando(false);
    const ticket = porElegir.ticket;
    setLineas((p) => {
      const l = p[v.codigoVale] ?? { cantidad: String(v.cantidadEmitida).replace(".", ","), precio: String(v.precioReferencial).replace(".", ","), ticket: "" };
      return { ...p, [v.codigoVale]: { ...l, ticket: l.ticket || ticket } }; // lo que ya se escribió a mano se respeta
    });
    setPorElegir(undefined);
    setTimeout(() => {
      document.getElementById(`t-${v.codigoVale}`)?.scrollIntoView({ block: "center", behavior: "smooth" });
      (ticket ? document.querySelector<HTMLElement>(".dock .btn.primary") : document.getElementById(`t-${v.codigoVale}`))?.focus({ preventScroll: true });
    }, 120);
  }, [porElegir, todos, vista, parcial, texto, lista.data, lista.actualizando]);

  // ---- QR del comprobante del grifo: rellena el número de ticket y cruza RUC y monto ----
  const [ticketDe, setTicketDe] = useState<string>();

  async function leerTicket(codigo: string, texto: string): Promise<Veredicto> {
    if (/^CCVALE:/i.test(texto.trim())) return { cerrar: false, aviso: "Ese es el QR del vale. Aquí hay que escanear el QR del ticket que imprimió el grifo." };
    const t = leerTicketQr(texto);
    if (!t) return { cerrar: false, aviso: "No reconocí un número de ticket en ese código. Prueba con el QR del comprobante o escribe el número a mano." };
    if (t.ruc) {
      const v = await http<Vale>(`${base("api")}/api/vales/${encodeURIComponent(codigo)}`).catch(() => null);
      if (v && v.codProveedor !== t.ruc)
        return { cerrar: false, aviso: `Este comprobante es del RUC ${t.ruc}, pero el vale es de ${titulo(v.proveedor)} (RUC ${v.codProveedor}). ¿Es el ticket correcto?` };
    }
    editar(codigo, "ticket", t.ticket);
    const l = lineas[codigo];
    const imp = l && decimalOk(l.cantidad) && decimalOk(l.precio) ? num(l.cantidad) * num(l.precio) : null;
    if (t.total != null && imp != null && Math.abs(t.total - imp) > Math.max(0.5, imp * 0.01))
      toast.warning(`Ticket ${t.ticket} leído, pero el monto no coincide`, { description: `El comprobante marca ${soles(t.total)} y el vale calcula ${soles(imp)}. Revisa los galones y el precio real.` });
    else toast.success(`Ticket ${t.ticket} leído`, { description: t.total != null ? `Monto del comprobante: ${soles(t.total)}` : undefined });
    return { cerrar: true };
  }

  /** Un lector USB que «teclea» el QR completo del comprobante dentro del campo ticket también se reconoce solo. */
  function escribirTicket(codigo: string, valor: string) {
    if (valor.includes("|") && leerTicketQr(valor)) {
      editar(codigo, "ticket", "");
      leerTicket(codigo, valor).then((r) => !r.cerrar && toast.error("Ticket no aceptado", { description: r.aviso }));
    } else editar(codigo, "ticket", valor);
  }

  function escribirBusqueda(t: string) {
    if (QR_COMPLETO.test(t.trim())) {
      setTexto("");
      leerQR(t.trim()).then((r) => !r.cerrar && toast.error("No se pudo atender", { description: r.aviso }));
    } else setTexto(t);
  }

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
      <Recorrido actual="atender" />
      <div className="session-bar">
        <span className="dot" aria-hidden />
        <span><b style={{ fontWeight: 500 }}>{sesion.usuario}</b> · {sesion.todos ? "todos los grifos" : <>RUC <span className="mono">{sesion.ruc}</span></>}</span>
        {resumen.data && <span className="muted num" style={{ marginLeft: "auto" }}>{resumen.data.autorizados} por atender · {resumen.data.consumidos} atendidos · {soles(resumen.data.importe)}</span>}
        <button className="btn ghost sm" style={resumen.data ? undefined : { marginLeft: "auto" }} onClick={onSalir} title="Volver a cargar mi sesión del grifo"><RefreshCw size={14} aria-hidden /> Recargar</button>
      </div>

      {!sesion.todos && <AlcanceNota paso="atender" actor={sesion.usuario} ruc={sesion.ruc} />}

      <section className="panel" aria-label="Vales del grifo">
        <div className="toolbar">
          <div className="chips" role="group" aria-label="Vista">
            <button className="chip" aria-pressed={vista === 1} onClick={() => { setVista(1); setLineas({}); }}>Por atender</button>
            <button className="chip" aria-pressed={vista === 2} onClick={() => { setVista(2); setLineas({}); }}>Atendidos</button>
          </div>
          <button className="btn escanear" onClick={() => setEscaneando(true)} title="Escanear el QR impreso en el vale"><QrCode size={16} aria-hidden /> Escanear QR</button>
          <div className="field grow" style={{ marginLeft: "auto", maxWidth: 320 }}>
            <label className="sr-only" htmlFor="q-at">Buscar</label>
            <div className="input-icon"><Search size={16} aria-hidden /><input id="q-at" type="search" className="input" placeholder="Código, placa o trabajador" value={texto} onChange={(e) => escribirBusqueda(e.target.value)} autoComplete="off" /></div>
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
          <Empty icono={<Fuel size={20} />} titulo={busca ? "Ningún vale coincide" : vista === 1 ? "Nada por atender" : "Aún no hay atenciones"} texto={busca ? "Prueba con otro código, trabajador o placa." : vista === 1 ? "Cuando la jefatura autorice vales de tu grifo aparecerán aquí." : "Las atenciones que registres quedarán en esta lista."} />
        ) : (
          <div className={`pick${busca ? " filtrando" : ""}`} style={{ opacity: lista.actualizando ? 0.6 : 1 }}>
            {items.map((v) => {
              const l = lineas[v.codigoVale];
              const err = l && intento ? errorLinea(v, l) : {};
              const imp = l && decimalOk(l.cantidad) && decimalOk(l.precio) ? num(l.cantidad) * num(l.precio) : null;
              return (
                <div key={v.codigoVale} className="pick-row" data-sel={!!l} style={vista === 2 ? { gridTemplateColumns: "minmax(0,1fr) auto", cursor: "default" } : undefined} onClick={vista === 1 ? () => alternar(v) : undefined}>
                  {vista === 1 && <span className="check"><input type="checkbox" checked={!!l} onChange={() => alternar(v)} onClick={(e) => e.stopPropagation()} aria-label={`Elegir vale ${v.codigoVale}`} /></span>}
                  <div className="mid">
                    <div className="code"><button className="row-btn mono" onClick={(e) => { e.stopPropagation(); abrir(v.codigoVale); }}><Resaltar texto={v.codigoVale} q={busca} /></button></div>
                    <div className="desc"><Resaltar texto={titulo(v.trabajador)} q={busca} /> · {sesion.todos && <>{titulo(v.proveedor)} · </>}{v.placa ? <Resaltar texto={v.placa} q={busca} /> : "sin placa"}{v.tipoVehiculo && ` · ${titulo(v.tipoVehiculo)}`} · {titulo(v.zonal)}</div>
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
                          <div style={{ display: "flex", gap: 6 }}>
                            <input id={`t-${v.codigoVale}`} className="input code" style={{ flex: 1, minWidth: 0 }} value={l.ticket} aria-invalid={!!err.ticket} onChange={(e) => escribirTicket(v.codigoVale, e.target.value)} placeholder="T001-00452" autoComplete="off" />
                            <button type="button" className="btn" style={{ padding: "0 11px" }} onClick={() => setTicketDe(v.codigoVale)} aria-label={`Escanear el QR del ticket del vale ${v.codigoVale}`} title="Escanear el QR del ticket del grifo"><QrCode size={16} aria-hidden /></button>
                          </div>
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

      {escaneando && <Escaner onLeer={leerQR} onCerrar={() => setEscaneando(false)} />}
      {ticketDe && (
        <Escaner
          titulo="Escanear el QR del ticket"
          ayuda="Apunta la cámara al QR (o código de barras) del comprobante que imprimió el grifo: el número de ticket se rellena solo. Si no tiene, ciérralo y escríbelo."
          formatos={["qr_code", "code_128", "code_39", "itf", "ean_13"]}
          onLeer={(t) => leerTicket(ticketDe, t)}
          onCerrar={() => {
            const campo = `t-${ticketDe}`;
            setTicketDe(undefined);
            setTimeout(() => document.getElementById(campo)?.focus(), 80); // si se cierra sin leer, se escribe a mano
          }}
        />
      )}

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

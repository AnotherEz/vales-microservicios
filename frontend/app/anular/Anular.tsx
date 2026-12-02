"use client";
import { ArrowLeft, Ban, CheckCircle2, Search } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { ApiError, base, http } from "@/lib/api";
import { fechaHora, limpio, numero, soles, titulo } from "@/lib/format";
import { camposVale, coincide, useIndiceVales } from "@/lib/indice";
import { avisarCambio } from "@/lib/resumen";
import type { ValeAnular } from "@/lib/types";
import { ConfirmButton } from "@/components/ConfirmButton";
import { useTicket } from "@/components/Ticket";
import { Badge, Callout, Empty, ErrorState, Field, PageHead, Resaltar, Skeleton, Spinner } from "@/components/ui";

export function Anular() {
  const params = useSearchParams();
  const inicial = params.get("codigo") ?? "";
  const { abrir } = useTicket();
  const { vales, listo, completo, error: errorIndice } = useIndiceVales();
  const [texto, setTexto] = useState("");
  const [filtro, setFiltro] = useState<"todos" | 0 | 1>("todos");
  const [codigo, setCodigo] = useState(inicial);
  const [vale, setVale] = useState<ValeAnular>();
  const [buscando, setBuscando] = useState(false);
  const [errorBusqueda, setErrorBusqueda] = useState<ApiError>();
  const [motivo, setMotivo] = useState("");
  const [intento, setIntento] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [errorEnvio, setErrorEnvio] = useState<string>();
  const [hecho, setHecho] = useState(false);

  const q = texto.trim();
  // Se pueden anular los emitidos (0) y autorizados (1); el índice ya viene del más reciente al más antiguo.
  const anulables = useMemo(() => vales.filter((v) => v.estadoVale === 0 || v.estadoVale === 1), [vales]);
  const conteo = useMemo(() => ({ 0: anulables.filter((v) => v.estadoVale === 0).length, 1: anulables.filter((v) => v.estadoVale === 1).length }), [anulables]);
  const lista = useMemo(
    () => anulables.filter((v) => (filtro === "todos" || v.estadoVale === filtro) && (!q || coincide(camposVale(v), q))),
    [anulables, filtro, q],
  );
  // Lo que coincide con lo escrito pero ya no se puede anular: se avisa con el motivo en vez de dejarlo sin explicar.
  const noAnulables = useMemo(() => (q ? vales.filter((v) => v.estadoVale > 1 && coincide(camposVale(v), q)).slice(0, 10) : []), [vales, q]);

  async function buscar(c = codigo) {
    const limpioCodigo = c.trim();
    if (!limpioCodigo) return;
    setBuscando(true);
    setErrorBusqueda(undefined);
    setVale(undefined);
    setHecho(false);
    setMotivo("");
    setIntento(false);
    setErrorEnvio(undefined);
    try {
      setVale(await http<ValeAnular>(`${base("anular")}/api/vales/${encodeURIComponent(limpioCodigo)}`));
    } catch (e) {
      setErrorBusqueda(e as ApiError);
    } finally {
      setBuscando(false);
    }
  }

  function elegir(c: string) {
    setCodigo(c);
    buscar(c);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function volver() {
    setVale(undefined);
    setErrorBusqueda(undefined);
    setHecho(false);
    setMotivo("");
    setIntento(false);
    setErrorEnvio(undefined);
  }

  useEffect(() => {
    if (inicial) buscar(inicial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inicial]);

  const anulable = vale && (vale.estado_vale === 0 || vale.estado_vale === 1);
  const errorMotivo = motivo.trim().length < 5 ? "Cuéntanos por qué se anula (mínimo 5 caracteres)." : undefined;

  async function anular() {
    if (!vale) return;
    setIntento(true);
    setErrorEnvio(undefined);
    if (errorMotivo) return document.getElementById("motivo")?.focus();
    setEnviando(true);
    try {
      await http(`${base("anular")}/api/vales/${encodeURIComponent(vale.codigo_vale)}/anular`, { method: "PATCH", json: { motivo: motivo.trim() } });
      setHecho(true);
      toast.success(`Vale ${vale.codigo_vale} anulado`);
      avisarCambio();
      setVale(await http<ValeAnular>(`${base("anular")}/api/vales/${encodeURIComponent(vale.codigo_vale)}`));
    } catch (e) {
      setErrorEnvio(e instanceof Error ? e.message : "No se pudo anular el vale.");
    } finally {
      setEnviando(false);
    }
  }

  const enDetalle = !!(vale || buscando || errorBusqueda);

  return (
    <>
      <PageHead titulo="Anular un vale" texto="Elige el vale que quieres dar de baja. Solo se pueden anular los emitidos o autorizados; el motivo queda registrado y la acción no se puede deshacer." />
      <div className="stack" style={{ maxWidth: 900 }}>
        {enDetalle && (
          <div><button className="btn ghost sm" onClick={volver}><ArrowLeft size={15} aria-hidden /> Volver a la lista</button></div>
        )}

        {buscando && <div className="panel"><Skeleton filas={2} columnas="1fr 1fr" /></div>}

        {errorBusqueda && (errorBusqueda.status === 404
          ? <Callout tono="warn">No existe ningún vale con el código <span className="mono">{codigo.trim()}</span>. Revisa que esté completo.</Callout>
          : <div className="panel"><ErrorState error={errorBusqueda} onRetry={() => buscar()} servicio="Anulación" /></div>)}

        {!enDetalle && (
          <section className="panel" aria-labelledby="h-anulables">
            <div className="panel-head">
              <h2 id="h-anulables">Vales que se pueden anular</h2>
              <span className="sub num">{listo ? `${lista.length}${q || filtro !== "todos" ? ` de ${anulables.length}` : ""}` : "…"}</span>
            </div>
            <div className="toolbar">
              <div className="field grow" style={{ maxWidth: 420 }}>
                <label className="sr-only" htmlFor="q-anular">Buscar vale</label>
                <div className="input-icon">
                  <Search size={16} aria-hidden />
                  <input
                    id="q-anular" type="search" className="input" value={texto} autoComplete="off" spellCheck={false}
                    placeholder="Código, trabajador, grifo o placa" onChange={(e) => setTexto(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (lista.length === 1) elegir(lista[0].codigoVale); else if (!lista.length && /^[0-9A-Za-z-]{4,}$/.test(q)) { setCodigo(q); buscar(q); } } }}
                  />
                </div>
              </div>
              <div className="chips" role="group" aria-label="Estado">
                <button className="chip" aria-pressed={filtro === "todos"} onClick={() => setFiltro("todos")}>Todos <span className="num">{anulables.length}</span></button>
                <button className="chip" aria-pressed={filtro === 0} onClick={() => setFiltro(0)}>Emitidos <span className="num">{conteo[0]}</span></button>
                <button className="chip" aria-pressed={filtro === 1} onClick={() => setFiltro(1)}>Autorizados <span className="num">{conteo[1]}</span></button>
              </div>
            </div>

            {errorIndice && !listo ? (
              <ErrorState error={new ApiError("No se pudo cargar la lista de vales.", 0)} onRetry={() => window.location.reload()} servicio="Vales" />
            ) : !listo ? (
              <Skeleton filas={5} columnas="1.4fr 1fr .5fr" />
            ) : lista.length === 0 && noAnulables.length === 0 ? (
              <Empty
                icono={<Ban size={20} />}
                titulo={q || filtro !== "todos" ? "Ningún vale anulable coincide" : "No hay vales por anular"}
                texto={q ? (completo ? "Prueba con otro código, trabajador o grifo." : "La lista no trae todos los vales; pulsa Enter para buscar este código en el servicio.") : filtro !== "todos" ? "No hay vales en ese estado." : "Los vales emitidos o autorizados aparecerán aquí."}
              />
            ) : (
              <div className="pick" role="list" aria-label="Vales anulables">
                {[...lista, ...noAnulables].map((v) => {
                  const bloqueado = v.estadoVale > 1;
                  const motivoNo = v.estadoVale === 4 ? "Ya estaba anulado." : v.estadoVale === 2 ? "Ya se atendió en el grifo: solo se anulan vales emitidos o autorizados." : "Ya fue usado: solo se anulan vales emitidos o autorizados.";
                  return (
                  <div key={v.codigoVale} role="listitem" className={`pick-row${bloqueado ? " no-anulable" : ""}`} style={{ gridTemplateColumns: "minmax(0,1fr) auto" }}>
                    <div className="mid">
                      <div className="code">
                        <button className="row-btn mono" onClick={() => (bloqueado ? abrir(v.codigoVale) : elegir(v.codigoVale))} aria-label={bloqueado ? `Ver ficha del vale ${v.codigoVale}` : `Anular vale ${v.codigoVale}`}><Resaltar texto={v.codigoVale} q={q} /></button>
                        <span style={{ marginLeft: 8 }}><Badge estado={v.estadoVale} /></span>
                      </div>
                      <div className="desc"><Resaltar texto={titulo(v.trabajador)} q={q} /> · <Resaltar texto={titulo(v.proveedor)} q={q} /> · {titulo(v.localidad)}</div>
                    </div>
                    <div className="amt row" style={{ gap: 12 }}>
                      <div><b>{numero(v.cantidadEmitida)} gal</b><span>{fechaHora(v.fechaEmision)}</span></div>
                      {bloqueado ? (
                        <button className="btn sm no-anular" aria-disabled="true" data-motivo={motivoNo} title={motivoNo} onClick={(e) => e.preventDefault()}><Ban size={14} aria-hidden /> Anular</button>
                      ) : (
                        <button className="btn sm danger" onClick={() => elegir(v.codigoVale)}><Ban size={14} aria-hidden /> Anular</button>
                      )}
                    </div>
                  </div>
                  );
                })}
              </div>
            )}

          </section>
        )}

        {vale && (
          <section className="confirm-box stack" style={{ gap: 18 }} aria-live="polite">
            <div className="row" style={{ justifyContent: "space-between" }}>
              <div>
                <div className="ticket-code" style={{ fontSize: 22 }}>{vale.codigo_vale}</div>
                <div className="muted" style={{ marginTop: 4 }}>{titulo(vale.razon_social)} · {titulo(vale.nom_localidad)}</div>
              </div>
              <Badge estado={vale.estado_vale} />
            </div>
            <dl className="kv">
              <dt>Cantidad</dt><dd className="num">{numero(vale.cantidad_emitida)} gal{vale.precio != null && ` × ${soles(vale.precio)}`}</dd>
              <dt>Emitido</dt><dd>{fechaHora(vale.fecha_emision)}</dd>
              {vale.estado_vale === 4 && (<><dt>Anulado</dt><dd>{fechaHora(vale.fecha_anulacion)}{vale.observacion_anulacion && <span className="sub">{limpio(vale.observacion_anulacion)}</span>}</dd></>)}
            </dl>

            {hecho ? (
              <>
                <Callout tono="ok" icono={<CheckCircle2 size={16} />}><b>Vale anulado.</b> Ya no aparecerá para autorizar ni atender.</Callout>
                <div className="row"><button className="btn" onClick={volver}><ArrowLeft size={15} aria-hidden /> Anular otro vale</button></div>
              </>
            ) : vale.estado_vale === 4 ? (
              <Callout tono="warn">Este vale ya estaba anulado.</Callout>
            ) : !anulable ? (
              <Callout tono="warn"><b>No se puede anular.</b> El vale ya fue {vale.estado_vale === 2 ? "atendido en el grifo" : "usado"}; solo los emitidos o autorizados pueden darse de baja.</Callout>
            ) : (
              <div className="stack" style={{ gap: 14 }}>
                <Field label="Motivo de la anulación" htmlFor="motivo" error={intento ? errorMotivo : undefined} hint="Quedará registrado junto al vale.">
                  <textarea id="motivo" className="textarea" value={motivo} onChange={(e) => setMotivo(e.target.value)} aria-invalid={intento && !!errorMotivo} maxLength={250} />
                </Field>
                {errorEnvio && <Callout tono="bad"><b>No se anuló.</b> {errorEnvio}</Callout>}
                <div className="row">
                  <ConfirmButton className="btn danger" confirmar="Sí, anular definitivamente" onConfirm={anular} disabled={enviando}>{enviando ? <Spinner /> : <Ban size={16} aria-hidden />} Anular vale</ConfirmButton>
                </div>
              </div>
            )}
          </section>
        )}
      </div>
    </>
  );
}

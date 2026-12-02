"use client";
import { CheckCheck, RefreshCw, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { ApiError } from "@/lib/api";
import { fecha, numero, soles, titulo } from "@/lib/format";
import { avisarCambio } from "@/lib/resumen";
import { autorizarVales, conectarServicio, contextoAutorizar, salirAutorizar } from "@/lib/sesion";
import type { ContextoAutorizar } from "@/lib/types";
import { AlcanceNota, Recorrido } from "@/components/Recorrido";
import { useTicket } from "@/components/Ticket";
import { Badge, Empty, ErrorState, PageHead, Skeleton, Spinner } from "@/components/ui";

/** Lo último que se vio en esta pestaña: se pinta al instante al volver y se renueva en segundo plano. */
let memoCtx: ContextoAutorizar | undefined;

export default function Autorizar() {
  const [ctx, setCtx] = useState<ContextoAutorizar | null | undefined>(memoCtx);
  const [error, setError] = useState<ApiError>();
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [confirmando, setConfirmando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const { abrir } = useTicket();

  // Un solo ingreso: si el servicio no tiene sesión, se abre solo con la cuenta de servicio.
  const cargar = useCallback(() => {
    setError(undefined);
    if (!memoCtx) setCtx(undefined);
    contextoAutorizar()
      .catch(async (e: ApiError) => {
        if (e.status !== 401 && e.status !== 403) throw e;
        await conectarServicio("autorizar");
        return contextoAutorizar();
      })
      .then((c) => { memoCtx = c ?? undefined; setCtx(c ?? null); })
      .catch((e: ApiError) => setError(e));
  }, []);
  useEffect(cargar, [cargar]);

  const pendientes = useMemo(() => ctx?.vales.filter((v) => v.estado_vale === 0) ?? [], [ctx]);
  const autorizados = useMemo(() => ctx?.vales.filter((v) => v.estado_vale === 1) ?? [], [ctx]);
  const elegidos = pendientes.filter((v) => sel.has(v.id_vale));
  const importe = elegidos.reduce((s, v) => s + v.importe_estimado, 0);
  const todos = pendientes.length > 0 && elegidos.length === pendientes.length;

  const alternar = (id: string) => {
    setConfirmando(false);
    setSel((p) => {
      const n = new Set(p);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  };

  async function autorizar() {
    setEnviando(true);
    try {
      const nuevo = await autorizarVales(elegidos.map((v) => v.id_vale));
      memoCtx = nuevo;
      setCtx(nuevo);
      toast.success(elegidos.length === 1 ? "1 vale autorizado" : `${elegidos.length} vales autorizados`, { description: "Ya pueden atenderse en el grifo." });
      setSel(new Set());
      setConfirmando(false);
      avisarCambio();
    } catch (e) {
      toast.error("No se pudo autorizar", { description: e instanceof Error ? e.message : undefined });
      if (e instanceof ApiError && (e.status === 401 || e.status === 403)) cargar();
    } finally {
      setEnviando(false);
    }
  }

  // Si la sesión del servicio venció, se renueva sola.
  async function renovar() {
    await salirAutorizar().catch(() => {});
    memoCtx = undefined;
    setSel(new Set());
    cargar();
  }

  return (
    <>
      <PageHead titulo="Autorizar vales" texto="La jefatura revisa los vales emitidos de su zonal (el administrador, los de todas) y los autoriza para que el grifo pueda atenderlos." />
      {error ? (
        <div className="panel"><ErrorState error={error} onRetry={cargar} servicio="Autorización" /></div>
      ) : ctx === undefined ? (
        <div className="panel"><Skeleton filas={4} columnas="24px 1.4fr 1fr .5fr" /></div>
      ) : ctx === null ? (
        <div className="panel"><ErrorState error={new ApiError("No se pudo abrir la sesión de la jefatura.", 401)} onRetry={cargar} servicio="Autorización" /></div>
      ) : (
        <div className="stack">
          <Recorrido actual="autorizar" />
          <div className="session-bar">
            <span className="dot" aria-hidden />
            <span><b style={{ fontWeight: 500 }}>{ctx.cuenta.nombre}</b> · {ctx.cuenta.zonales.length > 3 ? `todas las zonales (${ctx.cuenta.zonales.length})` : ctx.cuenta.zonales.map((z) => titulo(z.nom_zona)).join(", ")}</span>
            <button className="btn ghost sm" style={{ marginLeft: "auto" }} onClick={renovar} title="Volver a cargar mi sesión de jefatura"><RefreshCw size={14} aria-hidden /> Recargar</button>
          </div>

          <AlcanceNota paso="autorizar" actor={ctx.cuenta.nombre} zonales={ctx.cuenta.zonales.map((z) => z.nom_zona)} visibles={ctx.vales.map((v) => v.codigo_vale)} />

          <section className="panel" aria-labelledby="h-pend">
            <div className="panel-head">
              <h2 id="h-pend">Esperando autorización</h2>
              <span className="sub num">{pendientes.length} {pendientes.length === 1 ? "vale" : "vales"}</span>
              {pendientes.length > 1 && (
                <button className="btn sm ghost push" onClick={() => { setConfirmando(false); setSel(todos ? new Set() : new Set(pendientes.map((v) => v.id_vale))); }}>
                  <CheckCheck size={14} aria-hidden /> {todos ? "Quitar selección" : "Elegir todos"}
                </button>
              )}
            </div>
            {pendientes.length === 0 ? (
              <Empty icono={<ShieldCheck size={20} />} titulo="Todo al día" texto="No hay vales esperando autorización en tu zonal. Los vales nuevos aparecen aquí apenas se emiten.">
                <Link href="/emitir" className="btn sm">Emitir un vale</Link>
              </Empty>
            ) : (
              <div className="pick" role="group" aria-label="Vales por autorizar">
                {pendientes.map((v) => (
                  <div key={v.id_vale} className="pick-row" data-sel={sel.has(v.id_vale)} onClick={() => alternar(v.id_vale)}>
                    <span className="check"><input type="checkbox" checked={sel.has(v.id_vale)} onChange={() => alternar(v.id_vale)} onClick={(e) => e.stopPropagation()} aria-label={`Elegir vale ${v.codigo_vale}`} /></span>
                    <div className="mid">
                      <div className="code"><button className="row-btn mono" onClick={(e) => { e.stopPropagation(); abrir(v.codigo_vale); }} aria-label={`Ver ficha del vale ${v.codigo_vale}`}>{v.codigo_vale}</button></div>
                      <div className="desc">{titulo(v.trabajador)} · {titulo(v.grifo)} · {titulo(v.localidad)}</div>
                    </div>
                    <div className="amt"><b>{soles(v.importe_estimado)}</b><span>{numero(v.cantidad_emitida)} gal · {fecha(v.fecha_emision)}</span></div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {autorizados.length > 0 && (
            <section className="panel" aria-labelledby="h-aut">
              <div className="panel-head"><h2 id="h-aut">Autorizados, esperando al grifo</h2><span className="sub num">{autorizados.length}</span></div>
              <div className="pick">
                {autorizados.map((v) => (
                  <div key={v.id_vale} className="pick-row" style={{ cursor: "default", gridTemplateColumns: "minmax(0,1fr) auto" }}>
                    <div className="mid">
                      <div className="code">{v.codigo_vale} <span style={{ marginLeft: 8 }}><Badge estado={1} /></span></div>
                      <div className="desc">{titulo(v.trabajador)} · {titulo(v.grifo)}</div>
                    </div>
                    <div className="amt"><b>{soles(v.importe_estimado)}</b><span>{numero(v.cantidad_emitida)} gal</span></div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {elegidos.length > 0 && (
            <div className="dock" role="region" aria-label="Acción sobre la selección">
              <div className="grow">
                {confirmando ? <>¿Autorizar <b>{elegidos.length}</b> {elegidos.length === 1 ? "vale" : "vales"} por <b>{soles(importe)}</b>?</> : <><b>{elegidos.length}</b> {elegidos.length === 1 ? "elegido" : "elegidos"} · {soles(importe)}</>}
              </div>
              {confirmando ? (
                <>
                  <button className="btn ghost" onClick={() => setConfirmando(false)} disabled={enviando}>Cancelar</button>
                  <button className="btn primary" onClick={autorizar} disabled={enviando}>{enviando ? <Spinner /> : <ShieldCheck size={16} aria-hidden />} Sí, autorizar</button>
                </>
              ) : (
                <>
                  <button className="btn ghost" onClick={() => setSel(new Set())}>Quitar</button>
                  <button className="btn primary" onClick={() => setConfirmando(true)}><ShieldCheck size={16} aria-hidden /> Autorizar</button>
                </>
              )}
            </div>
          )}
        </div>
      )}
    </>
  );
}

"use client";
import { CheckCheck, LogOut, ShieldCheck } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { ApiError } from "@/lib/api";
import { fecha, numero, soles, titulo } from "@/lib/format";
import { avisarCambio } from "@/lib/resumen";
import { autorizarVales, contextoAutorizar, loginAutorizar, salirAutorizar } from "@/lib/sesion";
import type { ContextoAutorizar } from "@/lib/types";
import { LoginServicio } from "@/components/LoginServicio";
import { useTicket } from "@/components/Ticket";
import { Badge, Empty, ErrorState, PageHead, Skeleton, Spinner } from "@/components/ui";

const DEMOS = ["piura", "chulucanas", "paita", "sullana", "talara", "sechura"].map((z) => ({ usuario: `demo.jefe.${z}`, clave: "demo" }));

export default function Autorizar() {
  const [ctx, setCtx] = useState<ContextoAutorizar | null>();
  const [error, setError] = useState<ApiError>();
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [confirmando, setConfirmando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const { abrir } = useTicket();

  const cargar = useCallback(() => {
    setError(undefined);
    contextoAutorizar()
      .then((c) => setCtx(c ?? null))
      .catch((e: ApiError) => (e.status === 401 || e.status === 403 ? setCtx(null) : setError(e)));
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
      setCtx(nuevo);
      toast.success(elegidos.length === 1 ? "1 vale autorizado" : `${elegidos.length} vales autorizados`, { description: "Ya pueden atenderse en el grifo." });
      setSel(new Set());
      setConfirmando(false);
      avisarCambio();
    } catch (e) {
      toast.error("No se pudo autorizar", { description: e instanceof Error ? e.message : undefined });
      if (e instanceof ApiError && (e.status === 401 || e.status === 403)) setCtx(null);
    } finally {
      setEnviando(false);
    }
  }

  async function salir() {
    await salirAutorizar().catch(() => {});
    setCtx(null);
    setSel(new Set());
  }

  return (
    <>
      <PageHead titulo="Autorizar vales" texto="La jefatura revisa los vales emitidos de su zonal y los autoriza para que el grifo pueda atenderlos." />
      {error ? (
        <div className="panel"><ErrorState error={error} onRetry={cargar} servicio="Autorización" /></div>
      ) : ctx === undefined ? (
        <div className="panel"><Skeleton filas={4} columnas="24px 1.4fr 1fr .5fr" /></div>
      ) : ctx === null ? (
        <LoginServicio
          titulo="Ingreso de la jefatura"
          texto="Cada jefatura ve y autoriza solo los vales de su zonal."
          demos={DEMOS}
          onEntrar={async (u, c) => setCtx(await loginAutorizar(u, c))}
        />
      ) : (
        <div className="stack">
          <div className="session-bar">
            <span className="dot" aria-hidden />
            <span><b style={{ fontWeight: 500 }}>{ctx.cuenta.nombre}</b> · {ctx.cuenta.zonales.map((z) => titulo(z.nom_zona)).join(", ")}</span>
            <button className="btn ghost sm" style={{ marginLeft: "auto" }} onClick={salir}><LogOut size={14} aria-hidden /> Salir</button>
          </div>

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
              <Empty icono={<ShieldCheck size={20} />} titulo="Todo al día" texto="No hay vales esperando autorización en tu zonal." />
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

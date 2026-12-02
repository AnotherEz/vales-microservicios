"use client";
import { Receipt, Search, Unlink } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { base, http } from "@/lib/api";
import { fecha, numero, soles, titulo } from "@/lib/format";
import { useConsulta } from "@/lib/hooks";
import { avisarCambio } from "@/lib/resumen";
import type { RespuestaAsociar, ValeFactura } from "@/lib/types";
import { ConfirmButton } from "@/components/ConfirmButton";
import { Recorrido } from "@/components/Recorrido";
import { useTicket } from "@/components/Ticket";
import { Badge, Empty, ErrorState, Field, PageHead, Skeleton, Spinner } from "@/components/ui";

export default function Facturar() {
  const pend = useConsulta(() => http<ValeFactura[]>(`${base("factura")}/api/vales/pendientes-factura`), []);
  const provs = useConsulta(() => http<{ ruc: string; razonSocial: string }[]>(`${base("api")}/api/catalogos/proveedores`).catch(() => []), []);
  const { abrir } = useTicket();
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [factura, setFactura] = useState("");
  const [intento, setIntento] = useState(false);
  const [enviando, setEnviando] = useState(false);

  const nombre = (ruc: string) => titulo(provs.data?.find((p) => p.ruc === ruc)?.razonSocial) || ruc;
  const grupos = useMemo(() => {
    const m = new Map<string, ValeFactura[]>();
    for (const v of pend.data ?? []) m.set(v.codProveedor, [...(m.get(v.codProveedor) ?? []), v]);
    return [...m.entries()];
  }, [pend.data]);

  const elegidos = (pend.data ?? []).filter((v) => sel.has(v.codigoVale));
  const proveedorActivo = elegidos[0]?.codProveedor;
  const total = elegidos.reduce((s, v) => s + (v.importe ?? 0), 0);
  const errorFactura = !/^[1-9]\d{0,17}$/.test(factura.trim()) ? "Escribe el número de la factura (solo dígitos, mayor que 0)." : undefined;

  const alternar = (v: ValeFactura) => setSel((p) => { const n = new Set(p); n.has(v.codigoVale) ? n.delete(v.codigoVale) : n.add(v.codigoVale); return n; });
  const grupoCompleto = (vs: ValeFactura[]) => vs.every((v) => sel.has(v.codigoVale));
  const alternarGrupo = (vs: ValeFactura[]) => setSel((p) => { const n = new Set(p); const todos = grupoCompleto(vs); vs.forEach((v) => (todos ? n.delete(v.codigoVale) : n.add(v.codigoVale))); return n; });

  async function asociar() {
    setIntento(true);
    if (errorFactura) return document.getElementById("n-factura")?.focus();
    setEnviando(true);
    try {
      const r = await http<RespuestaAsociar>(`${base("factura")}/api/vales/asociar-factura`, { method: "PUT", json: { codigoFactura: Number(factura), codigosVales: elegidos.map((v) => v.codigoVale) } });
      toast.success(`Factura ${r.codigoFactura} asociada`, { description: `${r.cantidadVales} ${r.cantidadVales === 1 ? "vale" : "vales"} · ${soles(r.montoTotalFacturado)}` });
      setSel(new Set());
      setFactura("");
      setIntento(false);
      pend.recargar();
      avisarCambio();
    } catch (e) {
      toast.error("No se pudo asociar", { description: e instanceof Error ? e.message : undefined });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <>
      <PageHead titulo="Facturar" texto="Asocia la factura del grifo a los vales ya atendidos. Una factura reúne vales de un solo grifo." />
      <div className="stack">
        <Recorrido actual="facturar" />
        <section className="panel" aria-labelledby="h-pend">
          <div className="panel-head"><h2 id="h-pend">Atendidos sin factura</h2>{pend.data && <span className="sub num">{pend.data.length} {pend.data.length === 1 ? "vale" : "vales"}</span>}</div>
          {pend.error ? (
            <ErrorState error={pend.error} onRetry={pend.recargar} servicio="Facturación" />
          ) : !pend.data ? (
            <Skeleton filas={4} columnas="24px 1.4fr 1fr .5fr" />
          ) : pend.data.length === 0 ? (
            <Empty icono={<Receipt size={20} />} titulo="No hay nada por facturar" texto="Los vales aparecen aquí cuando el grifo los atiende y todavía no tienen factura.">
              <Link href="/atender" className="btn sm">Ir a Atender</Link>
            </Empty>
          ) : (
            grupos.map(([ruc, vs]) => {
              const bloqueado = proveedorActivo != null && proveedorActivo !== ruc;
              return (
                <div key={ruc} style={{ opacity: bloqueado ? 0.45 : 1, transition: "opacity 160ms ease" }}>
                  <div className="toolbar" style={{ background: "var(--surface-2)" }}>
                    <div className="grow"><b style={{ fontWeight: 500 }}>{nombre(ruc)}</b> <span className="muted mono" style={{ marginLeft: 6 }}>{ruc}</span></div>
                    <span className="muted num">{vs.length} · {soles(vs.reduce((s, v) => s + (v.importe ?? 0), 0))}</span>
                    {bloqueado && <span className="muted" style={{ fontSize: 12.5 }}>Bloqueado: una factura es de un solo grifo</span>}
                    <button className="btn sm ghost" style={{ marginLeft: "auto" }} disabled={bloqueado} onClick={() => alternarGrupo(vs)}>{grupoCompleto(vs) ? "Quitar todos" : "Elegir todos"}</button>
                  </div>
                  <div className="pick">
                    {vs.map((v) => (
                      <div key={v.codigoVale} className="pick-row" data-sel={sel.has(v.codigoVale)} onClick={() => !bloqueado && alternar(v)} style={bloqueado ? { cursor: "not-allowed" } : undefined}>
                        <span className="check"><input type="checkbox" disabled={bloqueado} checked={sel.has(v.codigoVale)} onChange={() => alternar(v)} onClick={(e) => e.stopPropagation()} aria-label={`Elegir vale ${v.codigoVale}`} /></span>
                        <div className="mid">
                          <div className="code"><button className="row-btn mono" onClick={(e) => { e.stopPropagation(); abrir(v.codigoVale); }} aria-label={`Ver ficha del vale ${v.codigoVale}`}>{v.codigoVale}</button></div>
                          <div className="desc">Ticket {v.ticket ?? "—"} · consumido el {fecha(v.fechaConsumo)}</div>
                        </div>
                        <div className="amt"><b>{soles(v.importe)}</b><span>{numero(v.cantidadConsumida)} gal × {soles(v.precioReal)}</span></div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </section>

        {elegidos.length > 0 && (
          <div className="dock" role="region" aria-label="Asociar factura">
            <div className="grow"><b>{elegidos.length}</b> {elegidos.length === 1 ? "vale" : "vales"} de {nombre(proveedorActivo!)} · <b>{soles(total)}</b></div>
            <div className="field" style={{ minWidth: 190 }}>
              <label className="sr-only" htmlFor="n-factura">Número de factura</label>
              <input id="n-factura" className="input num" inputMode="numeric" placeholder="N.º de factura" value={factura} aria-invalid={intento && !!errorFactura} onChange={(e) => setFactura(e.target.value)} onKeyDown={(e) => e.key === "Enter" && asociar()} />
            </div>
            <button className="btn primary" onClick={asociar} disabled={enviando}>{enviando ? <Spinner /> : <Receipt size={16} aria-hidden />} Asociar</button>
          </div>
        )}
        {intento && errorFactura && elegidos.length > 0 && <p className="callout bad" role="alert">{errorFactura}</p>}

        <ConsultaFactura />
      </div>
    </>
  );
}

function ConsultaFactura() {
  const [n, setN] = useState("");
  const [buscada, setBuscada] = useState<string>();
  const { abrir } = useTicket();
  const q = useConsulta(() => http<ValeFactura[]>(`${base("factura")}/api/vales/factura/${buscada}`), [buscada], { activo: !!buscada });

  async function quitar(codigo: string) {
    try {
      await http(`${base("factura")}/api/vales/${encodeURIComponent(codigo)}/factura`, { method: "DELETE" });
      toast.success(`Vale ${codigo} quitado de la factura`);
      q.recargar();
      avisarCambio();
    } catch (e) {
      toast.error("No se pudo quitar", { description: e instanceof Error ? e.message : undefined });
    }
  }
  const valida = /^[1-9]\d{0,17}$/.test(n.trim());

  return (
    <section className="panel" aria-labelledby="h-fac">
      <div className="panel-head"><h2 id="h-fac">Consultar una factura</h2></div>
      <div className="panel-body stack" style={{ gap: 16 }}>
        <form className="finder" onSubmit={(e) => { e.preventDefault(); if (valida) setBuscada(n.trim()); }}>
          <Field label="Número de factura" htmlFor="f-n"><input id="f-n" className="input num" inputMode="numeric" value={n} onChange={(e) => setN(e.target.value)} autoComplete="off" /></Field>
          <button className="btn" type="submit" disabled={!valida}><Search size={15} aria-hidden /> Buscar</button>
        </form>
        {buscada && (q.error ? (
          q.error.status === 404 ? <p className="muted">La factura {buscada} no tiene vales asociados.</p> : <ErrorState error={q.error} onRetry={q.recargar} servicio="Facturación" />
        ) : !q.data ? <Skeleton filas={2} columnas="1fr 1fr .5fr" /> : q.data.length === 0 ? (
          <p className="muted">La factura {buscada} no tiene vales asociados.</p>
        ) : (
          <div className="table-wrap panel" style={{ borderRadius: "var(--r)" }}>
            <table className="t">
              <thead><tr><th>Vale</th><th>Estado</th><th className="right">Importe</th><th /></tr></thead>
              <tbody>
                {q.data.map((v) => (
                  <tr key={v.codigoVale}>
                    <td className="code-cell"><button className="row-btn mono" onClick={() => abrir(v.codigoVale)}>{v.codigoVale}</button></td>
                    <td><Badge estado={v.estadoVale} /></td>
                    <td className="num right">{soles(v.importe)}</td>
                    <td className="row-actions"><ConfirmButton onConfirm={() => quitar(v.codigoVale)} confirmar="Sí, quitar"><Unlink size={14} aria-hidden /> Quitar</ConfirmButton></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </div>
    </section>
  );
}

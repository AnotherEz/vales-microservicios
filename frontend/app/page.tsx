"use client";
import { ArrowRight, Fuel, Receipt, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { base, http, qs } from "@/lib/api";
import { ESTADOS, ORDEN_FLUJO, type EstadoCodigo } from "@/lib/estados";
import { entero, numero, soles } from "@/lib/format";
import { useConsulta } from "@/lib/hooks";
import { useResumen } from "@/lib/resumen";
import type { Pagina, Vale } from "@/lib/types";
import { TablaVales } from "@/components/TablaVales";
import { Empty, ErrorState, PageHead, Skeleton } from "@/components/ui";

const ESTADOS_TODOS: EstadoCodigo[] = [0, 1, 2, 3, 4];

export default function Panel() {
  const { porEstado, pendientesFactura, cargando, error, refrescar } = useResumen();
  const recientes = useConsulta(() => http<Pagina<Vale>>(`${base("api")}/api/vales${qs({ size: 6, sort: "fechaEmision", dir: "desc" })}`), []);

  const total = ESTADOS_TODOS.reduce<number>((s, e) => s + (porEstado?.[e]?.cantidad ?? 0), 0);
  const importe = (porEstado?.[2]?.importeTotal ?? 0) + (porEstado?.[3]?.importeTotal ?? 0);
  const galones = (porEstado?.[2]?.cantidadConsumida ?? 0) + (porEstado?.[3]?.cantidadConsumida ?? 0);

  const tareas = [
    { href: "/autorizar", n: porEstado?.[0]?.cantidad, t: "por autorizar", d: "La jefatura debe revisarlos", Icono: ShieldCheck },
    { href: "/atender", n: porEstado?.[1]?.cantidad, t: "listos para atender", d: "Autorizados, esperan en el grifo", Icono: Fuel },
    { href: "/facturar", n: pendientesFactura, t: "por facturar", d: "Consumidos sin factura asociada", Icono: Receipt },
  ];

  return (
    <>
      <PageHead titulo="Panel" texto="Dónde está cada vale y qué falta hacer hoy." />

      {error ? (
        <div className="panel"><ErrorState error={new Error("No se pudo leer el resumen")} onRetry={refrescar} servicio="Consulta de vales" /></div>
      ) : (
        <div className="stack">
          <section className="panel" aria-labelledby="h-recorrido">
            <div className="panel-head">
              <h2 id="h-recorrido">Recorrido de los vales</h2>
              <span className="sub">{cargando ? "Cargando…" : `${entero(total)} vales en total`}</span>
              <span className="push sub num">
                {cargando ? "" : `${numero(galones, 1)} gal consumidos · ${soles(importe)}`}
              </span>
            </div>
            <div className="panel-body">
              {cargando ? (
                <>
                  <div className="skel" style={{ height: 14, borderRadius: 99 }} />
                  <div className="legend">
                    {ESTADOS_TODOS.map((e) => (
                      <div key={e} style={{ padding: "8px 10px" }}>
                        <div className="skel" style={{ height: 24, width: 44 }} />
                        <div className="skel" style={{ height: 13, width: 70, marginTop: 8 }} />
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <>
                  <div className="pipeline" role="img" aria-label={ESTADOS_TODOS.map((e) => `${porEstado?.[e]?.cantidad ?? 0} ${ESTADOS[e].label.toLowerCase()}`).join(", ")}>
                    {ESTADOS_TODOS.filter((e) => (porEstado?.[e]?.cantidad ?? 0) > 0).map((e) => (
                      <Link key={e} href={`/vales?estado=${e}`} data-e={e} style={{ flexGrow: porEstado![e].cantidad }} aria-label={`${ESTADOS[e].label}: ver vales`} tabIndex={-1} />
                    ))}
                  </div>
                  <div className="legend">
                    {ESTADOS_TODOS.map((e) => (
                      <Link key={e} href={`/vales?estado=${e}`}>
                        <div className="n">{entero(porEstado?.[e]?.cantidad ?? 0)}</div>
                        <div className="l"><i style={{ background: `var(--e${e}-dot)` }} />{ESTADOS[e].label}</div>
                      </Link>
                    ))}
                  </div>
                </>
              )}
            </div>
          </section>

          <div className="two-col">
            <section className="panel" aria-labelledby="h-recientes">
              <div className="panel-head">
                <h2 id="h-recientes">Últimos emitidos</h2>
                <Link className="btn sm ghost push" href="/vales">Ver todos <ArrowRight size={14} aria-hidden /></Link>
              </div>
              {recientes.error ? (
                <ErrorState error={recientes.error} onRetry={recientes.recargar} servicio="Consulta de vales" />
              ) : !recientes.data ? (
                <Skeleton filas={6} columnas="1.1fr .7fr 1.2fr .6fr" />
              ) : recientes.data.content.length === 0 ? (
                <Empty icono={<Fuel size={20} />} titulo="Todavía no hay vales" texto="Emite el primero y aparecerá aquí.">
                  <Link className="btn primary" href="/emitir">Emitir un vale</Link>
                </Empty>
              ) : (
                <TablaVales vales={recientes.data.content} compacta />
              )}
            </section>

            <section className="panel" aria-labelledby="h-tareas">
              <div className="panel-head"><h2 id="h-tareas">Para hacer ahora</h2></div>
              <div className="queue">
                {tareas.map((t) => (
                  <Link key={t.href} href={t.href} className="item">
                    <span className="q-n">{cargando || t.n == null ? "–" : entero(t.n)}</span>
                    <span className="q-t"><b>{t.t}</b><span>{t.d}</span></span>
                    <ArrowRight className="q-go" size={17} aria-hidden />
                  </Link>
                ))}
              </div>
              <div className="panel-body" style={{ borderTop: "1px solid var(--line)" }}>
                <p className="muted" style={{ fontSize: 13 }}>
                  El vale avanza así: {ORDEN_FLUJO.map((e) => ESTADOS[e].label.toLowerCase()).join(" → ")}. Un vale emitido o autorizado puede anularse.
                </p>
              </div>
            </section>
          </div>
        </div>
      )}
    </>
  );
}

"use client";
import { BarChart3 } from "lucide-react";
import { useMemo, useState } from "react";
import { base, http, qs } from "@/lib/api";
import { entero, fecha, limpio, MESES, numero, soles, titulo } from "@/lib/format";
import { useConsulta } from "@/lib/hooks";
import type { GastoDetalle, GastoFila, GastoTotal, LocalidadGasto } from "@/lib/types";
import { BarChart } from "@/components/BarChart";
import { useTicket } from "@/components/Ticket";
import { Empty, ErrorState, PageHead, Skeleton } from "@/components/ui";

const ANIO = new Date().getFullYear();
const CORTO = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Set", "Oct", "Nov", "Dic"];

export default function Gastos() {
  const [anio, setAnio] = useState(ANIO);
  const [mes, setMes] = useState("");
  const [localidad, setLocalidad] = useState("");
  const { abrir } = useTicket();

  const locs = useConsulta(() => http<LocalidadGasto[]>(`${base("consulta")}/api/reportes/gastos/localidades`), []);
  // Para el gráfico: todo el año (ignora el mes elegido para que se vean los demás).
  const anual = useConsulta(() => http<GastoFila[]>(`${base("consulta")}/api/reportes/gastos${qs({ anio, localidad })}`), [anio, localidad]);
  const filtro = { anio, mes, localidad };
  const total = useConsulta(() => http<GastoTotal>(`${base("consulta")}/api/reportes/gastos/total${qs(filtro)}`), [anio, mes, localidad]);
  const detalle = useConsulta(() => http<GastoDetalle[]>(`${base("consulta")}/api/reportes/gastos/detalle${qs(filtro)}`), [anio, mes, localidad]);

  const barras = useMemo(() => {
    const m = new Array(12).fill(0);
    anual.data?.forEach((f) => (m[f.mes - 1] += f.gastoTotal));
    return m.map((v, i) => ({ clave: String(i + 1), etiqueta: CORTO[i], valor: v }));
  }, [anual.data]);

  const porLocalidad = useMemo(() => {
    const m = new Map<string, { vales: number; gal: number; gasto: number }>();
    anual.data?.filter((f) => !mes || String(f.mes) === mes).forEach((f) => {
      const k = limpio(f.localidad);
      const a = m.get(k) ?? { vales: 0, gal: 0, gasto: 0 };
      m.set(k, { vales: a.vales + f.cantidadVales, gal: a.gal + f.galonesConsumidos, gasto: a.gasto + f.gastoTotal });
    });
    return [...m.entries()].sort((a, b) => b[1].gasto - a[1].gasto);
  }, [anual.data, mes]);

  const zonas = useMemo(() => {
    const m = new Map<string, LocalidadGasto[]>();
    locs.data?.forEach((l) => m.set(l.zona, [...(m.get(l.zona) ?? []), l]));
    return [...m.entries()];
  }, [locs.data]);

  const periodo = mes ? `${MESES[Number(mes) - 1]} de ${anio}` : `${anio}`;
  const error = anual.error ?? total.error;

  return (
    <>
      <PageHead titulo="Gastos" texto="Lo consumido en los grifos por mes y localidad. Pulsa un mes del gráfico para filtrar." />
      <div className="stack">
        <div className="toolbar panel" style={{ borderBottom: "1px solid var(--line)" }}>
          <div className="field"><label htmlFor="anio" className="sr-only">Año</label>
            <select id="anio" className="select" value={anio} onChange={(e) => { setAnio(Number(e.target.value)); setMes(""); }}>{[ANIO, ANIO - 1, ANIO - 2].map((a) => <option key={a} value={a}>{a}</option>)}</select></div>
          <div className="field"><label htmlFor="mes" className="sr-only">Mes</label>
            <select id="mes" className="select" value={mes} onChange={(e) => setMes(e.target.value)}><option value="">Todo el año</option>{MESES.map((m, i) => <option key={m} value={i + 1}>{m[0].toUpperCase() + m.slice(1)}</option>)}</select></div>
          <div className="field" style={{ minWidth: 200 }}><label htmlFor="loc" className="sr-only">Localidad</label>
            <select id="loc" className="select" value={localidad} onChange={(e) => setLocalidad(e.target.value)}>
              <option value="">Todas las localidades</option>
              {zonas.map(([z, ls]) => <optgroup key={z} label={titulo(z)}>{ls.map((l) => <option key={l.idLocalidad} value={l.idLocalidad}>{titulo(l.nombre)}</option>)}</optgroup>)}
            </select></div>
        </div>

        {error ? (
          <div className="panel"><ErrorState error={error} onRetry={() => { anual.recargar(); total.recargar(); detalle.recargar(); }} servicio="Reporte de gastos" /></div>
        ) : (
          <>
            <div className="panel" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))" }}>
              {[
                { l: `Gasto en ${periodo}`, v: total.data ? soles(total.data.gastoTotal) : null },
                { l: "Galones consumidos", v: total.data ? numero(total.data.galonesConsumidos) : null },
                { l: "Vales", v: total.data ? entero(total.data.cantidadVales) : null },
                { l: "Precio medio por galón", v: total.data ? (total.data.galonesConsumidos > 0 ? soles(total.data.gastoTotal / total.data.galonesConsumidos) : "—") : null },
              ].map((k, i) => (
                <div key={k.l} style={{ padding: "16px 18px", borderLeft: i ? "1px solid var(--line)" : 0 }}>
                  <div className="muted" style={{ fontSize: 13 }}>{k.l}</div>
                  {k.v == null ? <div className="skel" style={{ height: 26, width: 110, marginTop: 6 }} /> : <div className="num" style={{ font: "600 24px var(--font-sans)", letterSpacing: "-0.02em", marginTop: 2 }}>{k.v}</div>}
                </div>
              ))}
            </div>

            <section className="panel" aria-labelledby="h-mes">
              <div className="panel-head"><h2 id="h-mes">Gasto por mes en {anio}</h2><span className="sub">soles</span></div>
              <div className="panel-body">
                {!anual.data ? <div className="skel" style={{ height: 220 }} /> : <BarChart datos={barras} activa={mes} onElegir={(m) => setMes(mes === m ? "" : m)} etiquetaEje={`Gasto por mes en ${anio}`} />}
              </div>
            </section>

            <div className="two-col">
              <section className="panel" aria-labelledby="h-loc">
                <div className="panel-head"><h2 id="h-loc">Por localidad</h2><span className="sub">{periodo}</span></div>
                {!anual.data ? <Skeleton filas={4} columnas="1.4fr .5fr .7fr .7fr" /> : porLocalidad.length === 0 ? (
                  <Empty icono={<BarChart3 size={20} />} titulo="Sin consumos en este periodo" texto="Prueba con otro mes o con todo el año." />
                ) : (
                  <div className="table-wrap"><table className="t"><thead><tr><th>Localidad</th><th className="right">Vales</th><th className="right">Galones</th><th className="right">Gasto</th></tr></thead>
                    <tbody>{porLocalidad.map(([n, d]) => <tr key={n}><td>{titulo(n)}</td><td className="num right">{entero(d.vales)}</td><td className="num right">{numero(d.gal)}</td><td className="num right"><b style={{ fontWeight: 500 }}>{soles(d.gasto)}</b></td></tr>)}</tbody></table></div>
                )}
              </section>
              <section className="panel" aria-labelledby="h-det">
                <div className="panel-head"><h2 id="h-det">Vales del periodo</h2></div>
                {!detalle.data ? <Skeleton filas={4} columnas="1fr .7fr" /> : detalle.data.length === 0 ? <Empty icono={<BarChart3 size={20} />} titulo="Sin vales" texto="No hay consumos con estos filtros." /> : (
                  <div style={{ maxHeight: 420, overflowY: "auto" }}>
                    {detalle.data.map((d) => (
                      <button key={d.codigoVale} className="list-btn" onClick={() => abrir(d.codigoVale)}>
                        <span style={{ flex: 1, minWidth: 0 }}><span className="mono" style={{ fontWeight: 500 }}>{d.codigoVale}</span><br /><span className="muted" style={{ fontSize: 13 }}>{titulo(d.municipio)} · {fecha(d.fechaConsumo)}</span></span>
                        <span className="num" style={{ textAlign: "right" }}><b style={{ fontWeight: 600 }}>{soles(d.importe)}</b><br /><span className="muted" style={{ fontSize: 12.5 }}>{numero(d.cantidadConsumida)} gal</span></span>
                      </button>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </>
        )}
      </div>
    </>
  );
}

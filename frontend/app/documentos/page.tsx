"use client";
import { ChevronLeft, ChevronRight, FileDown, FileSearch, Search } from "lucide-react";
import { useState } from "react";
import { base, http, qs, urlPdf } from "@/lib/api";
import { ESTADOS, type EstadoCodigo } from "@/lib/estados";
import { fecha, numero, titulo } from "@/lib/format";
import { useConsulta, useRetraso } from "@/lib/hooks";
import type { ValePdf } from "@/lib/types";
import { useTicket } from "@/components/Ticket";
import { Empty, ErrorState, PageHead, Skeleton } from "@/components/ui";

const TAM = 12;
const NOMBRE_A_CODIGO: Record<string, EstadoCodigo> = { EMITIDO: 0, AUTORIZADO: 1, CONSUMIDO: 2, USADO: 3, ANULADO: 4 };

export default function Documentos() {
  const { abrir } = useTicket();
  const [estado, setEstado] = useState("");
  const [dni, setDni] = useState("");
  const [pagina, setPagina] = useState(0);
  const dniOk = /^\d{8}$/.test(dni.trim()) ? dni.trim() : "";
  const dniRetraso = useRetraso(dniOk);

  const lista = useConsulta(() => http<ValePdf[]>(`${base("pdf")}/api/vales${qs({ estado, dni: dniRetraso, pagina, tamano: TAM })}`), [estado, dniRetraso, pagina]);
  const items = lista.data ?? [];
  const hayMas = items.length === TAM;
  const dniInvalido = dni.length > 0 && !dniOk;

  return (
    <>
      <PageHead titulo="Documentos" texto="Descarga el vale en PDF, listo para imprimir o entregar al trabajador." />
      <section className="panel" aria-label="Vales con PDF">
        <div className="toolbar">
          <div className="field" style={{ minWidth: 190 }}>
            <label className="sr-only" htmlFor="dni">DNI del trabajador</label>
            <div className="input-icon"><Search size={16} aria-hidden /><input id="dni" className="input num" inputMode="numeric" maxLength={8} placeholder="DNI del trabajador" value={dni} aria-invalid={dniInvalido} onChange={(e) => { setDni(e.target.value.replace(/\D/g, "")); setPagina(0); }} autoComplete="off" /></div>
          </div>
          <div className="field" style={{ minWidth: 170 }}>
            <label className="sr-only" htmlFor="est">Estado</label>
            <select id="est" className="select" value={estado} onChange={(e) => { setEstado(e.target.value); setPagina(0); }}>
              <option value="">Todos los estados</option>
              {Object.keys(NOMBRE_A_CODIGO).map((n) => <option key={n} value={n}>{ESTADOS[NOMBRE_A_CODIGO[n]].label}</option>)}
            </select>
          </div>
          {dniInvalido && <span className="muted" style={{ fontSize: 13 }}>El DNI tiene 8 dígitos.</span>}
        </div>

        {lista.error ? (
          <ErrorState error={lista.error} onRetry={lista.recargar} servicio="Documentos PDF" />
        ) : !lista.data ? (
          <Skeleton filas={6} columnas="1.1fr .7fr 1.2fr .6fr .6fr" />
        ) : items.length === 0 ? (
          <Empty icono={<FileSearch size={20} />} titulo="No hay vales con esos filtros" texto="Cambia el estado o revisa el DNI." />
        ) : (
          <div className="table-wrap" style={{ opacity: lista.actualizando ? 0.6 : 1, transition: "opacity 120ms ease" }}>
            <table className="t rt">
              <thead><tr><th>Código</th><th>Estado</th><th>Trabajador</th><th className="right">Galones</th><th>Emisión</th><th /></tr></thead>
              <tbody>
                {items.map((v) => {
                  const cod = NOMBRE_A_CODIGO[v.estado] ?? 0;
                  return (
                    <tr key={v.codigoVale}>
                      <td className="code-cell a-code"><button className="row-btn mono" onClick={() => abrir(v.codigoVale)}>{v.codigoVale}</button></td>
                      <td className="a-estado"><span className="badge" data-e={cod}>{ESTADOS[cod].label}</span></td>
                      <td className="a-grifo">{titulo(v.trabajador)}<span className="sub">{titulo(v.proveedor)}</span></td>
                      <td data-label="Galones" className="num right a-gal">{numero(v.cantidadEmitida)}</td>
                      <td data-label="Emisión" className="num a-imp">{fecha(v.fechaEmision)}</td>
                      <td className="row-actions a-acc"><a className="btn sm" href={urlPdf(v.codigoVale)} target="_blank" rel="noopener noreferrer"><FileDown size={14} aria-hidden /> PDF</a></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {lista.data && (pagina > 0 || hayMas) && (
          <div className="pager">
            <span className="num">Página {pagina + 1}</span>
            <div className="push">
              <button className="btn sm" disabled={pagina === 0} onClick={() => setPagina(pagina - 1)} aria-label="Página anterior"><ChevronLeft size={15} /></button>
              <button className="btn sm" disabled={!hayMas} onClick={() => setPagina(pagina + 1)} aria-label="Página siguiente"><ChevronRight size={15} /></button>
            </div>
          </div>
        )}
      </section>
    </>
  );
}

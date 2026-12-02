"use client";
import { Ban, Copy, FileDown, X } from "lucide-react";
import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { base, http, urlPdf } from "@/lib/api";
import { fecha, fechaHora, limpio, numero, soles, titulo } from "@/lib/format";
import { useConsulta } from "@/lib/hooks";
import type { Vale } from "@/lib/types";
import { CodigoQR } from "./CodigoQR";
import { Badge, ErrorState } from "./ui";

interface Ctx {
  abrir: (codigo: string) => void;
}
const TicketCtx = createContext<Ctx>({ abrir: () => {} });
export const useTicket = () => useContext(TicketCtx);

export function TicketProvider({ children }: { children: React.ReactNode }) {
  const [codigo, setCodigo] = useState<string | null>(null);
  const ref = useRef<HTMLDialogElement>(null);

  const abrir = useCallback((c: string) => setCodigo(c), []);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (codigo && !d.open) d.showModal();
  }, [codigo]);

  const cerrar = () => ref.current?.close();

  return (
    <TicketCtx.Provider value={{ abrir }}>
      {children}
      <dialog
        ref={ref}
        className="sheet"
        aria-label="Detalle del vale"
        onClose={() => setTimeout(() => setCodigo(null), 340)}
        onClick={(e) => e.target === ref.current && cerrar()}
      >
        {codigo && <Contenido codigo={codigo} cerrar={cerrar} />}
      </dialog>
    </TicketCtx.Provider>
  );
}

function Contenido({ codigo, cerrar }: { codigo: string; cerrar: () => void }) {
  const q = useConsulta(() => http<Vale>(`${base("api")}/api/vales/${encodeURIComponent(codigo)}`), [codigo]);
  const v = q.data;
  const puedeAnular = v && (v.estadoVale === 0 || v.estadoVale === 1);

  return (
    <>
      <div className="sheet-head">
        <h2>Detalle del vale</h2>
        <button className="icon-btn" onClick={cerrar} aria-label="Cerrar detalle" autoFocus>
          <X size={18} />
        </button>
      </div>
      <div className="sheet-body">
        {q.error ? (
          <ErrorState error={q.error} onRetry={q.recargar} servicio="Consulta de vales" />
        ) : !v ? (
          <TicketCargando codigo={codigo} />
        ) : (
          <Hoja v={v} />
        )}
      </div>
      {v && (
        <div className="sheet-foot">
          <a className="btn primary" href={urlPdf(v.codigoVale)} target="_blank" rel="noopener noreferrer">
            <FileDown size={16} aria-hidden /> Descargar PDF
          </a>
          <button
            className="btn"
            onClick={() => navigator.clipboard.writeText(v.codigoVale).then(() => toast.success("Código copiado"), () => toast.error("No se pudo copiar"))}
          >
            <Copy size={15} aria-hidden /> Copiar código
          </button>
          {puedeAnular && (
            <Link className="btn danger" href={`/anular?codigo=${encodeURIComponent(v.codigoVale)}`} onClick={cerrar}>
              <Ban size={15} aria-hidden /> Anular
            </Link>
          )}
        </div>
      )}
    </>
  );
}

function TicketCargando({ codigo }: { codigo: string }) {
  return (
    <div className="ticket" aria-busy="true">
      <div className="ticket-top">
        <div className="ticket-code">{codigo}</div>
        <div className="skel" style={{ height: 22, width: 96, marginTop: 12, borderRadius: 99 }} />
      </div>
      <div className="perf" />
      <div className="ticket-mid" style={{ display: "grid", gap: 12 }}>
        {[70, 55, 80, 45, 62].map((w, i) => (
          <div className="skel" key={i} style={{ height: 14, width: `${w}%` }} />
        ))}
      </div>
    </div>
  );
}

function Hoja({ v }: { v: Vale }) {
  const anulado = v.estadoVale === 4;
  const hechos = [true, !!v.fechaAutorizacion || (v.estadoVale >= 1 && !anulado), !!v.fechaConsumo || (v.estadoVale >= 2 && !anulado), v.codigoFactura != null];
  const actual = hechos.lastIndexOf(true);
  const etapas = [
    { n: "Emitido", f: v.fechaEmision },
    { n: "Autorizado", f: v.fechaAutorizacion },
    { n: "Atendido", f: v.fechaConsumo },
    { n: "Facturado", f: null as string | null },
  ];
  const estimado = v.cantidadEmitida != null && v.precioContrato != null ? v.cantidadEmitida * v.precioContrato : null;

  return (
    <div className="stack" style={{ gap: 16 }}>
      <article className="ticket">
        <div className="ticket-top">
          <div className="ticket-code">{v.codigoVale}</div>
          <div className="ticket-meta">
            <Badge estado={v.estadoVale} />
            <span>
              {titulo(v.zonal)} · {titulo(v.localidad)}
            </span>
          </div>
        </div>
        <div className="perf" aria-hidden />
        <div className="ticket-mid">
          <ol className="steps" data-anulado={anulado} aria-label="Avance del vale">
            {etapas.map((e, i) => (
              <li className="step" key={e.n} data-hecho={hechos[i]} data-actual={i === actual && !anulado}>
                <b>{e.n}</b>
                <time>{i === 3 ? (v.codigoFactura != null ? `N.º ${v.codigoFactura}` : "—") : hechos[i] && e.f ? fecha(e.f) : "—"}</time>
              </li>
            ))}
          </ol>
        </div>
        {v.estadoVale <= 1 && (
          <>
            <div className="perf" aria-hidden />
            <div className="ticket-qr">
              <CodigoQR codigo={v.codigoVale} tamano={128} />
              <div className="txt">
                <b>{v.estadoVale === 1 ? "Para el grifo" : "Todavía no se puede atender"}</b>
                <p>
                  {v.estadoVale === 1
                    ? "Muestra este QR al operador: con un escaneo en Atender se llenan el vale y el número de ticket. También va impreso en el PDF."
                    : "El QR ya funciona, pero el grifo no podrá atender el vale hasta que la jefatura lo autorice."}
                </p>
                <span>El QR lleva una firma: uno falsificado no se acepta.</span>
              </div>
            </div>
          </>
        )}
        <div className="perf" aria-hidden />
        <div className="ticket-mid">
          <dl className="kv">
            <dt>Grifo</dt>
            <dd>
              {titulo(v.proveedor)}
              <span className="sub mono">{v.codProveedor}</span>
            </dd>
            <dt>Trabajador</dt>
            <dd>
              {titulo(v.trabajador)}
              <span className="sub mono">DNI {v.dniTrabajador}</span>
            </dd>
            {v.nroContrato && (
              <>
                <dt>Contrato</dt>
                <dd className="mono">{v.nroContrato}</dd>
              </>
            )}
            {v.centroCosto && (
              <>
                <dt>Centro de costo</dt>
                <dd>
                  {titulo(v.centroCosto)}
                  <span className="sub mono">{v.codCentroCosto}</span>
                </dd>
              </>
            )}
            {v.unidad && (
              <>
                <dt>Unidad</dt>
                <dd>
                  {titulo(v.unidad)}
                  {v.placa && <span className="sub mono">{v.placa}</span>}
                </dd>
              </>
            )}
            {v.idSuministro && (
              <>
                <dt>Suministro</dt>
                <dd className="mono">{v.idSuministro}</dd>
              </>
            )}
            {v.ticket && (
              <>
                <dt>Ticket de grifo</dt>
                <dd className="mono">{v.ticket}</dd>
              </>
            )}
            {v.codigoFactura != null && (
              <>
                <dt>Factura</dt>
                <dd className="mono">{v.codigoFactura}</dd>
              </>
            )}
            {v.observacion && (
              <>
                <dt>Observación</dt>
                <dd>{limpio(v.observacion)}</dd>
              </>
            )}
            <dt>Emitido</dt>
            <dd>
              {fechaHora(v.fechaEmision)}
              {v.usuario && <span className="sub">por {v.usuario}</span>}
            </dd>
          </dl>
        </div>
        <div className="perf" aria-hidden />
        <div className="ticket-total">
          {v.importe != null ? (
            <>
              <span className="lbl">Importe consumido</span>
              <span className="big">{soles(v.importe)}</span>
              <span className="line-sub">
                {numero(v.cantidadConsumida)} gal × {soles(v.precioReal)} · pedidos {numero(v.cantidadEmitida)} gal
              </span>
            </>
          ) : (
            <>
              <span className="lbl">Importe estimado</span>
              <span className="big">{soles(estimado)}</span>
              <span className="line-sub">
                {v.cantidadEmitida != null ? `${numero(v.cantidadEmitida)} gal` : "Sin cantidad"}
                {v.precioContrato != null && ` × ${soles(v.precioContrato)} por galón (precio de contrato)`}
              </span>
            </>
          )}
        </div>
      </article>
      {anulado && (
        <div className="callout bad">
          <Ban size={16} aria-hidden />
          <div>
            <b>Anulado</b> el {fechaHora(v.fechaAnulacion)}
            {v.observacionAnulacion && <div>Motivo: {limpio(v.observacionAnulacion)}</div>}
          </div>
        </div>
      )}
    </div>
  );
}

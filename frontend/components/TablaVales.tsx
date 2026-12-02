"use client";
import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import { fecha, numero, soles, titulo } from "@/lib/format";
import type { Vale } from "@/lib/types";
import { useTicket } from "./Ticket";
import { Badge, Resaltar } from "./ui";

export type CampoOrden = "fechaEmision" | "importe" | "codigoVale" | "estadoVale" | "proveedor" | "trabajador" | "cantidad";
export interface Orden { campo: CampoOrden; dir: "asc" | "desc" }

function Encabezado({ campo, children, orden, onOrden, className }: { campo: CampoOrden; children: React.ReactNode; orden?: Orden; onOrden?: (c: CampoOrden) => void; className?: string }) {
  if (!onOrden) return <th scope="col" className={className}>{children}</th>;
  const activo = orden?.campo === campo;
  const Icono = !activo ? ChevronsUpDown : orden!.dir === "asc" ? ArrowUp : ArrowDown;
  return (
    <th scope="col" className={className} aria-sort={activo ? (orden!.dir === "asc" ? "ascending" : "descending") : "none"}>
      <button type="button" className="ord" onClick={() => onOrden(campo)} title="Ordenar por esta columna">
        {children}
        <Icono size={13} aria-hidden />
      </button>
    </th>
  );
}

/** Tabla de vales que, en pantallas angostas, se convierte en lista de tarjetas. Abre la ficha al pulsar. Con `onOrden`, los encabezados ordenan. */
export function TablaVales({ vales, seleccion, compacta, resaltar, orden, onOrden }: { vales: Vale[]; seleccion?: string; compacta?: boolean; resaltar?: string; orden?: Orden; onOrden?: (c: CampoOrden) => void }) {
  const { abrir } = useTicket();
  return (
    <div className="table-wrap">
      <table className="t rt">
        <thead>
          <tr>
            <Encabezado campo="codigoVale" orden={orden} onOrden={onOrden}>Código</Encabezado>
            <Encabezado campo="estadoVale" orden={orden} onOrden={onOrden}>Estado</Encabezado>
            <Encabezado campo="proveedor" orden={orden} onOrden={onOrden}>Grifo</Encabezado>
            {!compacta && <Encabezado campo="trabajador" orden={orden} onOrden={onOrden}>Trabajador</Encabezado>}
            {!compacta && <Encabezado campo="cantidad" orden={orden} onOrden={onOrden} className="right">Galones</Encabezado>}
            {compacta ? <th scope="col" className="right">Galones</th> : <Encabezado campo="importe" orden={orden} onOrden={onOrden} className="right">Importe</Encabezado>}
            {!compacta && <Encabezado campo="fechaEmision" orden={orden} onOrden={onOrden}>Emisión</Encabezado>}
          </tr>
        </thead>
        <tbody className="reordena" key={orden ? `${orden.campo}:${orden.dir}` : "fijo"}>
          {vales.map((v, i) => (
            <tr
              key={v.codigoVale}
              style={{ "--i": Math.min(i, 12) } as React.CSSProperties}
              data-click
              data-selected={seleccion === v.codigoVale}
              tabIndex={0}
              onClick={() => abrir(v.codigoVale)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  abrir(v.codigoVale);
                }
              }}
              aria-label={`Vale ${v.codigoVale}, ${v.estadoDescripcion.toLowerCase()}`}
            >
              <td className="code-cell a-code"><Resaltar texto={v.codigoVale} q={resaltar} /></td>
              <td className="a-estado"><Badge estado={v.estadoVale} /></td>
              <td className="a-grifo">
                <Resaltar texto={titulo(v.proveedor)} q={resaltar} />
                <span className="sub">{titulo(v.localidad)}</span>
              </td>
              {!compacta && <td data-label="Trabajador" className="hide-sm"><Resaltar texto={titulo(v.trabajador)} q={resaltar} /></td>}
              {!compacta && <td data-label="Galones" className="num right a-gal">{v.cantidadConsumida != null ? numero(v.cantidadConsumida) : numero(v.cantidadEmitida)}</td>}
              <td data-label={compacta ? "Galones" : "Importe"} className={`num right ${compacta ? "a-gal" : "a-imp"}`}>{compacta ? numero(v.cantidadConsumida ?? v.cantidadEmitida) : soles(v.importe)}</td>
              {!compacta && <td data-label="Emisión" className="num hide-sm">{fecha(v.fechaEmision)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

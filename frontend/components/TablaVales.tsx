"use client";
import { fecha, numero, soles, titulo } from "@/lib/format";
import type { Vale } from "@/lib/types";
import { useTicket } from "./Ticket";
import { Badge } from "./ui";

/** Tabla de vales que, en pantallas angostas, se convierte en lista de tarjetas. Abre la ficha al pulsar. */
export function TablaVales({ vales, seleccion, compacta }: { vales: Vale[]; seleccion?: string; compacta?: boolean }) {
  const { abrir } = useTicket();
  return (
    <div className="table-wrap">
      <table className="t rt">
        <thead>
          <tr>
            <th scope="col">Código</th>
            <th scope="col">Estado</th>
            <th scope="col">Grifo</th>
            {!compacta && <th scope="col">Trabajador</th>}
            {!compacta && <th scope="col" className="right">Galones</th>}
            <th scope="col" className="right">{compacta ? "Galones" : "Importe"}</th>
            {!compacta && <th scope="col">Emisión</th>}
          </tr>
        </thead>
        <tbody>
          {vales.map((v) => (
            <tr
              key={v.codigoVale}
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
              <td className="code-cell a-code">{v.codigoVale}</td>
              <td className="a-estado"><Badge estado={v.estadoVale} /></td>
              <td className="a-grifo">
                {titulo(v.proveedor)}
                <span className="sub">{titulo(v.localidad)}</span>
              </td>
              {!compacta && <td data-label="Trabajador" className="hide-sm">{titulo(v.trabajador)}</td>}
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

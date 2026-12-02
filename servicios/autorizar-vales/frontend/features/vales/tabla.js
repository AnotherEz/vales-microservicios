import F from "../../shared/formato.js";
import { iconAction, icon } from "../../components/controles.js";
import { DataTable } from "../../components/tabla.js";
import { catalogos as C } from "../../state/catalogos.js";
import { abrirDetalleVale } from "./detalle.js";

const e = F.escape;
const definitions = {
  id: {
    key: "id",
    label: "Código",
    identity: true,
    value: F.code,
    render: (v) =>
      `<button class="sort-button code" data-row-action="detail" data-id="${e(v.id)}">${e(F.code(v))}</button><small class="table-provider">${icon("map-pin")}${e(v.zone)}</small>`,
  },
  worker: {
    key: "worker",
    label: "Trabajador",
    value: (v) => C.worker(v.worker)?.name ?? v.workerName,
  },
  supply: {
    key: "supply",
    label: "Suministro",
    value: (v) => C.supply(v.supply)?.name,
  },
  quantity: {
    key: "quantity",
    label: "Emitido (gal)",
    numeric: true,
    render: (v) => F.qty(v.quantity),
  },
  emission: {
    key: "emission",
    label: "Emisión",
    render: (v) => e(F.date(v.emission)),
  },
  actions: {
    key: "actions",
    label: "Acciones",
    sortable: false,
    render: (v) =>
      iconAction("Ver vale " + F.reference(v), "eye", `data-row-action="detail" data-id="${e(v.id)}"`),
  },
};
export const columnasVale = (keys) => keys.map((key) => ({ ...definitions[key] }));

export function crearTablaVales(host, config) {
  return new DataTable(host, {
    searchLabel: "Buscar por código o trabajador",
    empty: "No se encontraron vales",
    ...config,
    searchValues: vale => [C.worker(vale.worker)?.name ?? vale.workerName, C.provider(vale.provider)?.name, C.supply(vale.supply)?.name],
    selectionPageLabel: "Seleccionar los vales de esta página",
    selectionLabel: vale => "Seleccionar vale " + F.reference(vale),
    onAction(action, vale) {
      if (action === "detail") abrirDetalleVale(vale);
      else config.onAction?.(action, vale);
    },
  });
}

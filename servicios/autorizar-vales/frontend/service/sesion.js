import { cargarContexto } from "../api/sesion-api.js";
import { cargarCatalogos } from "../state/catalogos.js";
import { cargarPerfil } from "../state/permisos.js";
import { reemplazarVales, vales } from "../state/vales.js";

let pendiente = Promise.resolve();

export function enOrden(operacion) {
  const siguiente = pendiente.then(operacion);
  pendiente = siguiente.catch(() => {});
  return siguiente;
}

export function aplicarContexto({ cuenta, vales: documentos }) {
  reemplazarVales(documentos);
  cargarPerfil(cuenta);
  cargarCatalogos(vales.all());
}

export const actualizarSesion = () => enOrden(async () => aplicarContexto(await cargarContexto()));

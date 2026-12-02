import autorizacion from "../features/vales/autorizar.js";
import { servicios } from "./servicios.js";

export const rutas = { autorizacion };
export const tituloRuta = ruta => servicios.find(servicio => servicio.id === ruta)?.label;

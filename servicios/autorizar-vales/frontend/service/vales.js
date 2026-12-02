import { autorizarVales as autorizar } from "../api/vales-api.js";
import { aplicarContexto, enOrden } from "./sesion.js";

export const autorizarVales = ids =>
  enOrden(async () => aplicarContexto(await autorizar(ids)));

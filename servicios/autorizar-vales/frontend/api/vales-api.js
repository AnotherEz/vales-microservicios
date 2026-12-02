import { solicitar } from "./cliente-http.js";

export const autorizarVales = ids => solicitar("/api/vales/autorizacion", { vales: ids });

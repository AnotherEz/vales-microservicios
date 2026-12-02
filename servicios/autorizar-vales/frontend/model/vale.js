import { centesimos, identificador } from "./valores.js";

const fechaLima = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Lima" });
const responsable = evento => evento && { name: evento.nombre, role: evento.cargo };
const fechaEvento = evento => evento?.fecha && fechaLima.format(new Date(evento.fecha));

export function mapearVale(datos) {
  const eventos = new Map((datos.responsables || []).map(evento => [evento.accion, evento]));
  const emision = eventos.get("EMISION"), autorizacion = eventos.get("AUTORIZACION");
  return {
    id: identificador(datos.id_vale), code: datos.codigo_vale,
    zoneCode: datos.cod_zonal, zone: datos.zonal, locality: datos.localidad,
    provider: datos.cod_proveedor, providerName: datos.grifo,
    supply: datos.id_suministro, supplyName: datos.suministro,
    worker: datos.dni_trabajador || "t-" + datos.id_trabajador, workerDocument: datos.dni_trabajador || "",
    workerName: datos.trabajador, unit: identificador(datos.codigo_unidad_movil), plate: datos.placa,
    center: datos.centro_costo, org: datos.unidad_organizativa, contract: datos.nrocontrato || "S/C",
    centerLocality: datos.localidad_centro, centerLocationReference: datos.referencia_ubicacion_centro,
    unitBase: datos.zonal_base_unidad,
    third: datos.tercero, hasThird: datos.codigo_tercero != null, destination: datos.destino_tercero, emission: datos.fecha_emision,
    quantity: centesimos(datos.cantidad_emitida), price: centesimos(datos.precio_referencial),
    state: datos.estado_vale, note: datos.observacion,
    registeredActor: datos.registrado_por, registeredBy: responsable(emision), registeredAt: fechaEvento(emision),
    authorizedBy: responsable(autorizacion), authorized: fechaEvento(autorizacion),
  };
}

/** Respuesta de vales-api (camelCase). */
export interface Vale {
  codigoVale: string;
  codZonal: string;
  zonal: string;
  codLocalidad: string;
  localidad: string;
  codProveedor: string;
  proveedor: string;
  nroContrato: string | null;
  dniTrabajador: string;
  trabajador: string;
  fechaEmision: string;
  idSuministro: string | null;
  cantidadEmitida: number | null;
  precioContrato: number | null;
  codCentroCosto: string | null;
  centroCosto: string | null;
  codigoUnidadMovil: number | null;
  unidad: string | null;
  placa: string | null;
  estadoVale: number;
  estadoDescripcion: string;
  observacion: string | null;
  fechaConsumo: string | null;
  cantidadConsumida: number | null;
  precioReal: number | null;
  importe: number | null;
  ticket: string | null;
  usuario: string | null;
  codigoFactura: number | null;
  observacionAnulacion: string | null;
  fechaAutorizacion: string | null;
  fechaAnulacion: string | null;
  estadoComprobante: number | null;
}

export interface Pagina<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface ResumenEstado {
  estadoVale: number;
  estadoDescripcion: string;
  cantidad: number;
  importeTotal: number;
  cantidadEmitida: number;
  cantidadConsumida: number;
}

export interface Opcion { id: string; nombre: string }

/** Catálogos del servicio de emisión. */
export interface CatalogosEmision {
  zonales: { codigo: string; descripcion: string }[];
  localidades: { codigo: string; descripcion: string; codigoZonal: string }[];
  proveedores: { codigo: string; descripcion: string }[];
  trabajadores: { codigo: string; descripcion: string }[];
  contratos: { codigo: string; descripcion: string; codigoProveedor: string }[];
  centrosCosto: { codigo: string; descripcion: string }[];
  unidades: { codigo: string; descripcion: string }[];
}

/** El servicio de emisión solo devuelve el código nuevo y la fecha. */
export interface ValeEmitido {
  codigo: string;
  fechaEmision: string;
}

export interface SolicitudEmision {
  codigoZonal: string;
  codigoLocalidad: string;
  codigoProveedor: string;
  codigoTrabajador: string;
  contrato: string;
  suministro: string;
  cantidad: number | null;
  precio: number | null;
  centroCosto: string;
  unidad: number | null;
  observacion: string;
  usuario: string;
}

/** servicio anular (snake_case, tal como sale de la tabla). */
export interface ValeAnular {
  codigo_vale: string;
  estado_vale: number;
  estado_descripcion: string;
  cantidad_emitida: number | null;
  precio: number | null;
  fecha_emision: string;
  fecha_anulacion: string | null;
  observacion_anulacion: string | null;
  razon_social: string | null;
  nom_zona: string | null;
  nom_localidad: string | null;
  observacion: string | null;
  cod_trabajador: string;
}

/** servicio autorizar */
export interface ValeAutorizar {
  id_vale: string;
  codigo_vale: string;
  estado_vale: number;
  zonal: string;
  localidad: string;
  grifo: string;
  trabajador: string;
  dni_trabajador: string;
  suministro: string;
  cantidad_emitida: number;
  precio_referencial: number;
  importe_estimado: number;
  fecha_emision: string;
  observacion: string | null;
  placa: string | null;
  centro_costo: string | null;
  nrocontrato: string | null;
  responsables: { accion: string; fecha: string; nombre: string; cargo: string }[];
}

export interface ContextoAutorizar {
  cuenta: { actor: number; nombre: string; roles: { codigo_rol: string; cod_zonal: string }[]; zonales: { id_zona: string; nom_zona: string }[] };
  vales: ValeAutorizar[];
}

/** servicio atención */
export interface ValeAtencion {
  codigoVale: string;
  zonal: string;
  codZonal: string;
  localidad: string;
  proveedor: string;
  nrocontrato: string | null;
  trabajador: string;
  placa: string | null;
  tipoVehiculo: string | null;
  idSuministro: string | null;
  cantidadEmitida: number;
  precioReferencial: number;
  estadoVale: number;
  estado: string;
  fechaEmision: string;
  fechaConsumo: string | null;
  cantidadConsumida: number | null;
  precioReal: number | null;
  importe: number | null;
  ticket: string | null;
  usuario: string | null;
}

export interface PaginaAtencion {
  items: ValeAtencion[];
  total: number;
  pagina: number;
  tamanio: number;
}

/** servicio asociar factura (entidad JPA) */
export interface ValeFactura {
  codigoVale: string;
  estadoVale: number;
  codigoFactura: number | null;
  cantidadConsumida: number | null;
  precioReal: number | null;
  importe: number | null;
  fechaConsumo: string | null;
  ticket: string | null;
  codProveedor: string;
  codTrabajador: string;
  codZonal: string;
  codLocalidad: string;
}

export interface RespuestaAsociar {
  mensaje: string;
  codigoFactura: number;
  cantidadVales: number;
  montoTotalFacturado: number;
  codigosValesAsociados: string[];
}

/** servicio generar-pdf */
export interface ValePdf {
  codigoVale: string;
  fechaEmision: string;
  trabajador: string;
  proveedor: string;
  cantidadEmitida: number;
  estado: string;
}

/** servicio consulta */
export interface GastoFila {
  anio: number;
  mes: number;
  localidad: string;
  combustible: string;
  cantidadVales: number;
  galonesConsumidos: number;
  gastoTotal: number;
}
export interface GastoTotal { cantidadVales: number; galonesConsumidos: number; gastoTotal: number }
export interface GastoDetalle {
  codigoVale: string;
  fechaConsumo: string;
  municipio: string;
  suministro: string;
  cantidadConsumida: number;
  precioReal: number;
  importe: number;
  ticket: string;
}
export interface LocalidadGasto { idZona: string; zona: string; idLocalidad: string; nombre: string }

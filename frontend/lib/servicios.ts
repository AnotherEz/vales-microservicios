import type { ServicioId } from "./api";

export interface ServicioMeta {
  id: ServicioId;
  nombre: string;
  funcion: string;
  puerto: number;
  /** Ruta pública y barata para saber si el servicio responde. */
  salud: string;
  /** Con login propio (sesión + CSRF). */
  sesion?: boolean;
}

export const SERVICIOS: ServicioMeta[] = [
  { id: "emision", nombre: "Emisión de vales", funcion: "Emitir y editar vales", puerto: 8102, salud: "/health" },
  { id: "autorizar", nombre: "Autorización", funcion: "Jefatura autoriza vales", puerto: 8103, salud: "/api/csrf", sesion: true },
  { id: "atencion", nombre: "Atención en grifo", funcion: "Registrar el combustible entregado", puerto: 8104, salud: "/api/csrf", sesion: true },
  { id: "factura", nombre: "Facturación", funcion: "Asociar facturas a vales", puerto: 8105, salud: "/api/vales/pendientes-factura" },
  { id: "anular", nombre: "Anulación", funcion: "Dar de baja un vale", puerto: 8101, salud: "/api/health" },
  { id: "api", nombre: "Consulta de vales", funcion: "Búsqueda y catálogos (solo lectura)", puerto: 8107, salud: "/actuator/health" },
  { id: "consulta", nombre: "Reporte de gastos", funcion: "Gasto por mes y localidad", puerto: 8108, salud: "/api/reportes/gastos/total" },
  { id: "pdf", nombre: "Documentos PDF", funcion: "Generar el vale en PDF", puerto: 8106, salud: "/api/vales?tamano=1" },
];

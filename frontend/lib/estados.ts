/** Ciclo de vida de un vale. Los códigos son los de la tabla estado_vale de la base unificada. */
export type EstadoCodigo = 0 | 1 | 2 | 3 | 4;

export const ESTADOS: Record<EstadoCodigo, { label: string; corto: string; quien: string }> = {
  0: { label: "Emitido", corto: "Emitido", quien: "Esperando autorización de la jefatura" },
  1: { label: "Autorizado", corto: "Autorizado", quien: "Listo para que el grifo lo atienda" },
  2: { label: "Consumido", corto: "Consumido", quien: "Combustible entregado, falta facturar" },
  3: { label: "Usado", corto: "Usado", quien: "Consumo liquidado" },
  4: { label: "Anulado", corto: "Anulado", quien: "Dado de baja" },
};

export const ORDEN_FLUJO: EstadoCodigo[] = [0, 1, 2, 3];

export function estadoLabel(c: number | null | undefined): string {
  return c == null ? "Sin estado" : ESTADOS[c as EstadoCodigo]?.label ?? `Estado ${c}`;
}

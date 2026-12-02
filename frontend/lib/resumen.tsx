"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { base, http } from "./api";
import type { ResumenEstado, ValeFactura } from "./types";

interface Ctx {
  /** Cantidad de vales por estado (0..4), o undefined mientras carga. */
  porEstado?: Record<number, ResumenEstado>;
  pendientesFactura?: number;
  cargando: boolean;
  error: boolean;
  refrescar: () => void;
}

const ResumenCtx = createContext<Ctx>({ cargando: true, error: false, refrescar: () => {} });
export const useResumen = () => useContext(ResumenCtx);

export const EVENTO_CAMBIO = "vales:cambio";
/** Cualquier pantalla que modifique un vale avisa para que contadores y listas se actualicen. */
export const avisarCambio = () => window.dispatchEvent(new Event(EVENTO_CAMBIO));

export function ResumenProvider({ children }: { children: React.ReactNode }) {
  const [porEstado, setPorEstado] = useState<Record<number, ResumenEstado>>();
  const [pendientes, setPendientes] = useState<number>();
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(false);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let vivo = true;
    Promise.all([
      http<ResumenEstado[]>(`${base("api")}/api/vales/resumen`),
      http<ValeFactura[]>(`${base("factura")}/api/vales/pendientes-factura`).catch(() => undefined),
    ])
      .then(([r, p]) => {
        if (!vivo) return;
        setPorEstado(Object.fromEntries(r.map((x) => [x.estadoVale, x])));
        setPendientes(p?.length);
        setError(false);
      })
      .catch(() => vivo && setError(true))
      .finally(() => vivo && setCargando(false));
    return () => {
      vivo = false;
    };
  }, [tick]);

  const refrescar = useCallback(() => setTick((t) => t + 1), []);
  useEffect(() => {
    window.addEventListener(EVENTO_CAMBIO, refrescar);
    return () => window.removeEventListener(EVENTO_CAMBIO, refrescar);
  }, [refrescar]);

  const valor = useMemo(() => ({ porEstado, pendientesFactura: pendientes, cargando, error, refrescar }), [porEstado, pendientes, cargando, error, refrescar]);
  return <ResumenCtx.Provider value={valor}>{children}</ResumenCtx.Provider>;
}

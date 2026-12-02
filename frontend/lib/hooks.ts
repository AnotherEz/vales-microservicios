"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "./api";

export interface Consulta<T> {
  data: T | undefined;
  error: ApiError | undefined;
  cargando: boolean;
  /** true cuando ya hay datos y se está recargando (para no parpadear con un skeleton). */
  actualizando: boolean;
  recargar: () => void;
}

/** Carga datos al montar y cada vez que cambian `deps`. Ignora respuestas que llegan fuera de orden. */
export function useConsulta<T>(fn: () => Promise<T>, deps: unknown[], opciones: { activo?: boolean } = {}): Consulta<T> {
  const { activo = true } = opciones;
  const [data, setData] = useState<T>();
  const [error, setError] = useState<ApiError>();
  const [cargando, setCargando] = useState(activo);
  const [actualizando, setActualizando] = useState(false);
  const ultima = useRef(0);
  const [tick, setTick] = useState(0);
  const tieneDatos = useRef(false);

  useEffect(() => {
    if (!activo) return;
    const id = ++ultima.current;
    if (tieneDatos.current) setActualizando(true);
    else setCargando(true);
    fn()
      .then((d) => {
        if (id !== ultima.current) return;
        tieneDatos.current = true;
        setData(d);
        setError(undefined);
      })
      .catch((e) => {
        if (id !== ultima.current) return;
        setError(e instanceof ApiError ? e : new ApiError(String(e), 0));
      })
      .finally(() => {
        if (id !== ultima.current) return;
        setCargando(false);
        setActualizando(false);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick, activo]);

  const recargar = useCallback(() => setTick((t) => t + 1), []);
  return { data, error, cargando, actualizando, recargar };
}

/** Valor con retraso (para buscar mientras se escribe). */
export function useRetraso<T>(valor: T, ms = 280): T {
  const [v, setV] = useState(valor);
  useEffect(() => {
    const t = setTimeout(() => setV(valor), ms);
    return () => clearTimeout(t);
  }, [valor, ms]);
  return v;
}

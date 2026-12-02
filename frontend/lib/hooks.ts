"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "./api";
import { EVENTO_CAMBIO } from "./resumen";

export interface Consulta<T> {
  data: T | undefined;
  error: ApiError | undefined;
  cargando: boolean;
  /** true cuando ya hay datos y se está recargando (para no parpadear con un skeleton). */
  actualizando: boolean;
  recargar: () => void;
}

/**
 * Caché «mostrar ya, renovar enseguida» (stale-while-revalidate). Al volver a una pantalla se pinta al instante lo
 * último que se vio y, a la vez, se pide la versión nueva; cuando llega reemplaza a la anterior sin parpadeo.
 * Nunca queda un dato viejo: caduca a los 2 minutos, se borra entera cuando cualquier pantalla cambia un vale
 * (EVENTO_CAMBIO) y `recargar()` descarta la entrada. Solo vive en el navegador (nunca se comparte entre personas).
 */
const VIGENCIA = 2 * 60_000;
const cache = new Map<string, { d: unknown; t: number }>();
if (typeof window !== "undefined") window.addEventListener(EVENTO_CAMBIO, () => cache.clear());
const claveDe = (fn: () => unknown, deps: unknown[]) => {
  try {
    return `${fn.toString()}|${JSON.stringify(deps)}`;
  } catch {
    return "";
  }
};
const guardado = <T,>(k: string): T | undefined => {
  if (typeof window === "undefined" || !k) return undefined;
  const e = cache.get(k);
  if (!e) return undefined;
  if (Date.now() - e.t > VIGENCIA) return void cache.delete(k);
  return e.d as T;
};

/** Carga datos al montar y cada vez que cambian `deps`. Ignora respuestas que llegan fuera de orden. */
export function useConsulta<T>(fn: () => Promise<T>, deps: unknown[], opciones: { activo?: boolean } = {}): Consulta<T> {
  const { activo = true } = opciones;
  const inicial = activo ? guardado<T>(claveDe(fn, deps)) : undefined;
  const [data, setData] = useState<T | undefined>(inicial);
  const [error, setError] = useState<ApiError>();
  const [cargando, setCargando] = useState(activo && inicial === undefined);
  const [actualizando, setActualizando] = useState(false);
  const ultima = useRef(0);
  const [tick, setTick] = useState(0);
  const tieneDatos = useRef(inicial !== undefined);
  const silencioso = useRef(false);

  useEffect(() => {
    if (!activo) return;
    const id = ++ultima.current;
    const k = claveDe(fn, deps);
    const previo = guardado<T>(k);
    if (previo !== undefined && !tieneDatos.current) {
      // Cambio de filtros hacia algo ya visto: se pinta de inmediato y se renueva aparte.
      tieneDatos.current = true;
      setData(previo);
      silencioso.current = true;
    } else if (previo !== undefined) {
      setData(previo);
      silencioso.current = true;
    }
    if (tieneDatos.current) {
      if (!silencioso.current) setActualizando(true);
    } else setCargando(true);
    silencioso.current = false;
    fn()
      .then((d) => {
        if (id !== ultima.current) return;
        tieneDatos.current = true;
        if (k) cache.set(k, { d, t: Date.now() });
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

  const recargar = useCallback(() => {
    cache.clear(); // quien recarga a mano quiere lo último: nada de lo guardado se reutiliza
    setTick((t) => t + 1);
  }, []);

  // Todo es un solo sistema: si cualquier pantalla cambia un vale, al volver a la pestaña o cada 30 s,
  // la consulta se renueva sin parpadeos (los datos viejos siguen visibles hasta que llegan los nuevos).
  useEffect(() => {
    if (!activo) return;
    let ultimo = Date.now();
    const sincronizar = () => {
      if (document.visibilityState !== "visible") return;
      ultimo = Date.now();
      silencioso.current = true;
      setTick((t) => t + 1);
    };
    const alVolver = () => Date.now() - ultimo > 4000 && sincronizar();
    const reloj = setInterval(() => Date.now() - ultimo > 29000 && sincronizar(), 30000);
    window.addEventListener(EVENTO_CAMBIO, sincronizar);
    window.addEventListener("focus", alVolver);
    document.addEventListener("visibilitychange", alVolver);
    return () => {
      clearInterval(reloj);
      window.removeEventListener(EVENTO_CAMBIO, sincronizar);
      window.removeEventListener("focus", alVolver);
      document.removeEventListener("visibilitychange", alVolver);
    };
  }, [activo]);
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

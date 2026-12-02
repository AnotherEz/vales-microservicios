"use client";
import { useMemo } from "react";
import { useIndiceVales } from "./indice";
import { useResumen } from "./resumen";
import type { Vale } from "./types";

/**
 * Por qué un vale emitido no puede pasar por «Autorizar». El servicio de autorización solo trabaja con vales
 * completos (código de 10 dígitos, cantidad, precio y trabajador); los demás quedan fuera de su lista.
 * Devuelve la lista de motivos (vacía = se puede autorizar).
 */
export function motivosNoAutorizable(v: Vale): string[] {
  const m: string[] = [];
  if (!/^\d{10}$/.test(v.codigoVale)) m.push("su código no tiene el formato actual de 10 dígitos");
  if (v.cantidadEmitida == null || v.cantidadEmitida <= 0) m.push("no tiene cantidad de galones");
  if (v.precioContrato == null || v.precioContrato <= 0) m.push("no tiene precio");
  if (!v.dniTrabajador) m.push("no tiene trabajador");
  return m;
}

/** Vales emitidos que sí esperan autorización (lo que el menú y el recorrido muestran como pendiente). */
export function usePorAutorizar(): number | undefined {
  const { porEstado } = useResumen();
  const { vales, completo } = useIndiceVales();
  return useMemo(
    () => (completo ? vales.filter((v) => v.estadoVale === 0 && motivosNoAutorizable(v).length === 0).length : porEstado?.[0]?.cantidad),
    [completo, vales, porEstado],
  );
}

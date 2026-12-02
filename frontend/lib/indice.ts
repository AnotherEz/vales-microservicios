"use client";
import { useEffect, useSyncExternalStore } from "react";
import { base, http, qs } from "./api";
import { EVENTO_CAMBIO } from "./resumen";
import type { Pagina, Vale } from "./types";

/**
 * Índice local de vales para buscar al instante mientras se escribe.
 * Se carga una vez, lo comparten el listado y la paleta, y se renueva solo cuando cualquier
 * pantalla cambia un vale (EVENTO_CAMBIO), al volver a la pestaña y cada 30 s.
 */
const MAX = 2000;
interface Estado { vales: Vale[]; total: number; listo: boolean; error: boolean }
let estado: Estado = { vales: [], total: 0, listo: false, error: false };
const oyentes = new Set<() => void>();
let enCurso: Promise<void> | null = null;
let ultima = 0;
const emitir = () => oyentes.forEach((f) => f());

export function cargarIndice(): Promise<void> {
  if (enCurso) return enCurso;
  enCurso = http<Pagina<Vale>>(`${base("api")}/api/vales${qs({ size: MAX, page: 0, sort: "fechaEmision", dir: "desc" })}`)
    .then((p) => {
      estado = { vales: p.content, total: p.totalElements, listo: true, error: false };
      ultima = Date.now();
    })
    .catch(() => {
      estado = { ...estado, error: true, listo: estado.listo };
    })
    .finally(() => {
      enCurso = null;
      emitir();
    });
  return enCurso;
}

const suscribir = (f: () => void) => (oyentes.add(f), () => void oyentes.delete(f));
const foto = () => estado;
const vacio: Estado = { vales: [], total: 0, listo: false, error: false };

export function useIndiceVales() {
  const e = useSyncExternalStore(suscribir, foto, () => vacio);
  useEffect(() => {
    if (!ultima || Date.now() - ultima > 4000) void cargarIndice();
    const renovar = () => document.visibilityState === "visible" && void cargarIndice();
    const reloj = setInterval(renovar, 30000);
    window.addEventListener(EVENTO_CAMBIO, renovar);
    window.addEventListener("focus", renovar);
    return () => {
      clearInterval(reloj);
      window.removeEventListener(EVENTO_CAMBIO, renovar);
      window.removeEventListener("focus", renovar);
    };
  }, []);
  /** true cuando el índice contiene TODOS los vales (si no, la búsqueda debe ir al servidor). */
  return { ...e, completo: e.listo && e.total <= e.vales.length };
}

/** Quita tildes y pasa a minúsculas: «Gómez» coincide con «gomez». */
export const normalizar = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Todas las palabras escritas deben aparecer en alguno de los campos (código, trabajador, DNI, ticket, grifo…). */
export function coincide(campos: (string | number | null | undefined)[], q: string): boolean {
  const palabras = normalizar(q).split(/\s+/).filter(Boolean);
  if (!palabras.length) return true;
  const pajar = normalizar(campos.filter((c) => c != null).join(" "));
  return palabras.every((p) => pajar.includes(p));
}

export const camposVale = (v: Vale) => [v.codigoVale, v.trabajador, v.dniTrabajador, v.ticket, v.proveedor, v.placa, v.zonal, v.localidad, v.codigoFactura, v.estadoDescripcion];

"use client";
import { Info } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { useIndiceVales } from "@/lib/indice";
import { motivosNoAutorizable, usePorAutorizar } from "@/lib/conteos";
import { useResumen } from "@/lib/resumen";
import { titulo } from "@/lib/format";
import type { Vale } from "@/lib/types";
import { Callout } from "./ui";

export type Paso = "emitir" | "autorizar" | "atender" | "facturar";

const PASOS: { id: Paso; href: string; nombre: string; quien: string }[] = [
  { id: "emitir", href: "/emitir", nombre: "Emitir", quien: "Emisor" },
  { id: "autorizar", href: "/autorizar", nombre: "Autorizar", quien: "Jefatura" },
  { id: "atender", href: "/atender", nombre: "Atender", quien: "Grifo" },
  { id: "facturar", href: "/facturar", nombre: "Facturar", quien: "Facturación" },
];

/**
 * Las cuatro etapas de un vale, con cuántos esperan en cada una. Sirve de mapa:
 * dónde estás, quién actúa y a dónde va el vale después.
 */
export function Recorrido({ actual }: { actual: Paso }) {
  const { porEstado, pendientesFactura } = useResumen();
  const porAutorizar = usePorAutorizar();
  const cuenta: Record<Paso, number | undefined> = {
    emitir: undefined,
    autorizar: porAutorizar,
    atender: porEstado?.[1]?.cantidad,
    facturar: pendientesFactura,
  };
  return (
    <nav className="recorrido" aria-label="Recorrido de un vale">
      <ol>
        {PASOS.map((p, i) => {
          const n = cuenta[p.id];
          const activo = p.id === actual;
          return (
            <li key={p.id} data-activo={activo} aria-current={activo ? "step" : undefined}>
              <Link href={p.href} className="paso">
                <span className="num-paso" aria-hidden>{i + 1}</span>
                <span className="txt">
                  <b>{p.nombre}</b>
                  <small>{p.quien}{n != null && p.id !== "emitir" ? <> · <span className="num">{n} {n === 1 ? "espera" : "esperan"}</span></> : null}</small>
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

const mismo = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Vales de otras zonales/grifos que existen pero esta pantalla no puede mostrar. */
function agrupar(vales: Vale[], clave: (v: Vale) => string) {
  const m = new Map<string, number>();
  vales.forEach((v) => m.set(clave(v), (m.get(clave(v)) ?? 0) + 1));
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
}

/**
 * Explica por qué el contador del menú no coincide con lo que se ve en la lista:
 * esta sesión solo trabaja una zonal (autorizar) o un grifo (atender).
 */
export function AlcanceNota({ paso, actor, zonales, ruc, visibles }: { paso: "autorizar" | "atender"; actor: string; zonales?: string[]; ruc?: string; visibles?: string[] }) {
  const { vales, completo } = useIndiceVales();
  const estado = paso === "autorizar" ? 0 : 1;
  const fuera = useMemo(
    () =>
      vales.filter((v) => {
        if (v.estadoVale !== estado) return false;
        return paso === "autorizar" ? !(zonales ?? []).some((z) => mismo(z, v.zonal)) : v.codProveedor !== ruc;
      }),
    [vales, estado, paso, zonales, ruc],
  );
  // Vales de la propia zonal que existen pero la lista no trae (datos incompletos: sin suministro, trabajador, etc.).
  const ocultos = useMemo(() => {
    if (paso !== "autorizar" || !visibles) return [];
    const ve = new Set(visibles);
    return vales.filter((v) => v.estadoVale === 0 && (zonales ?? []).some((z) => mismo(z, v.zonal)) && !ve.has(v.codigoVale));
  }, [vales, paso, zonales, visibles]);
  if (!completo || (fuera.length === 0 && ocultos.length === 0)) return null;
  const grupos = agrupar(fuera, (v) => (paso === "autorizar" ? v.zonal : v.proveedor));
  const donde = paso === "autorizar" ? "zonales" : "grifos";
  return (
    <>
      {ocultos.length > 0 && (
        <Callout tono="warn" icono={<Info size={16} aria-hidden />}>
          <b>{ocultos.length} {ocultos.length === 1 ? "vale emitido no se puede autorizar" : "vales emitidos no se pueden autorizar"}:</b>
          <ul style={{ margin: "6px 0 0", paddingLeft: 18 }}>
            {ocultos.map((v) => {
              const m = motivosNoAutorizable(v);
              return <li key={v.codigoVale}><span className="mono">{v.codigoVale}</span>: {m.length ? m.join(" y ") : "no cumple las validaciones del servicio de autorización"}.</li>;
            })}
          </ul>
          <span style={{ display: "block", marginTop: 6 }}>Por eso no figuran en el contador. Si ya no corresponden, anúlalos desde <Link href="/anular" className="enlace">Anular</Link>.</span>
        </Callout>
      )}
      {fuera.length > 0 && (
    <Callout icono={<Info size={16} aria-hidden />}>
      <b>{fuera.length} {fuera.length === 1 ? "vale más está" : "vales más están"} fuera de tu alcance.</b>{" "}
      {paso === "autorizar" ? "Estás autorizando como" : "Estás atendiendo como"} <b>{actor}</b>, así que solo ves {paso === "autorizar" ? `la zonal ${(zonales ?? []).map(titulo).join(", ")}` : `los vales del grifo con RUC ${ruc}`}.
      {" "}Los otros están en {donde === "zonales" ? "estas zonales" : "estos grifos"}: {grupos.slice(0, 4).map(([n, c]) => `${titulo(n)} (${c})`).join("; ")}
      {grupos.length > 4 ? ` y ${grupos.length - 4} más` : ""}.{" "}
      <Link href={`/vales?estado=${estado}`} className="enlace">Verlos en Vales</Link>
    </Callout>
      )}
    </>
  );
}

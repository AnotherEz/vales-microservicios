"use client";
import { ChevronLeft, ChevronRight, Search, SearchX, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { base, http, qs } from "@/lib/api";
import { ESTADOS, type EstadoCodigo } from "@/lib/estados";
import { entero, limpio, titulo } from "@/lib/format";
import { useConsulta, useRetraso } from "@/lib/hooks";
import { useResumen } from "@/lib/resumen";
import type { Opcion, Pagina, Vale } from "@/lib/types";
import { TablaVales } from "@/components/TablaVales";
import { Empty, ErrorState, PageHead, Skeleton } from "@/components/ui";

const TAM = 12;
const ESTADOS_TODOS: EstadoCodigo[] = [0, 1, 2, 3, 4];

export function Listado() {
  const router = useRouter();
  const ruta = usePathname();
  const params = useSearchParams();
  const { porEstado } = useResumen();

  const estado = params.get("estado") ?? "";
  const zonal = params.get("zonal") ?? "";
  const proveedor = params.get("proveedor") ?? "";
  const pagina = Math.max(0, Number(params.get("p") ?? 0) || 0);
  const [texto, setTexto] = useState(params.get("q") ?? "");
  const q = useRetraso(texto.trim());

  const poner = (cambios: Record<string, string | number | null>) => {
    const n = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(cambios)) {
      if (v === null || v === "" || v === 0) n.delete(k);
      else n.set(k, String(v));
    }
    if (!("p" in cambios)) n.delete("p");
    router.replace(`${ruta}${n.size ? `?${n}` : ""}`, { scroll: false });
  };

  // El texto escrito se vuelca a la URL cuando termina el retraso.
  useEffect(() => {
    if ((params.get("q") ?? "") !== q) poner({ q: q || null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const zonales = useConsulta(() => http<Opcion[]>(`${base("api")}/api/catalogos/zonales`), []);
  const grifos = useConsulta(() => http<{ ruc: string; razonSocial: string }[]>(`${base("api")}/api/catalogos/proveedores`), []);
  const lista = useConsulta(
    () => http<Pagina<Vale>>(`${base("api")}/api/vales${qs({ estado, zonal, proveedor, q, page: pagina, size: TAM, sort: "fechaEmision", dir: "desc" })}`),
    [estado, zonal, proveedor, q, pagina],
  );

  const total = lista.data?.totalElements ?? 0;
  const paginas = lista.data?.totalPages ?? 0;
  const hayFiltros = !!(estado || zonal || proveedor || q);
  const desde = total === 0 ? 0 : pagina * TAM + 1;
  const hasta = Math.min(total, (pagina + 1) * TAM);

  return (
    <>
      <PageHead titulo="Vales" texto="Todos los vales de todos los servicios, en una sola lista. Pulsa uno para ver su recorrido." />
      <section className="panel" aria-label="Lista de vales">
        <div className="toolbar">
          <div className="field grow">
            <label className="sr-only" htmlFor="buscar">Buscar vales</label>
            <div className="input-icon">
              <Search size={16} aria-hidden />
              <input id="buscar" className="input" type="search" placeholder="Código, trabajador o ticket…" value={texto} onChange={(e) => setTexto(e.target.value)} autoComplete="off" />
            </div>
          </div>
          <div className="field" style={{ minWidth: 170 }}>
            <label className="sr-only" htmlFor="zonal">Zonal</label>
            <select id="zonal" className="select" value={zonal} onChange={(e) => poner({ zonal: e.target.value })}>
              <option value="">Todas las zonales</option>
              {zonales.data?.map((z) => <option key={z.id} value={z.id}>{titulo(z.nombre)}</option>)}
            </select>
          </div>
          <div className="field" style={{ minWidth: 170 }}>
            <label className="sr-only" htmlFor="grifo">Grifo</label>
            <select id="grifo" className="select" value={proveedor} onChange={(e) => poner({ proveedor: e.target.value })}>
              <option value="">Todos los grifos</option>
              {grifos.data?.map((g) => <option key={g.ruc} value={g.ruc}>{titulo(g.razonSocial)}</option>)}
            </select>
          </div>
          {hayFiltros && (
            <button className="btn ghost sm" onClick={() => { setTexto(""); router.replace(ruta, { scroll: false }); }}>
              <X size={14} aria-hidden /> Quitar filtros
            </button>
          )}
        </div>
        <div className="toolbar" style={{ paddingTop: 10, paddingBottom: 10 }}>
          <div className="chips scroll" role="group" aria-label="Filtrar por estado">
            <button className="chip" aria-pressed={estado === ""} onClick={() => poner({ estado: null })}>Todos</button>
            {ESTADOS_TODOS.map((e) => (
              <button key={e} className="chip" aria-pressed={estado === String(e)} onClick={() => poner({ estado: estado === String(e) ? null : e })}>
                <span className="dot" data-e={e} aria-hidden />
                {ESTADOS[e].label}
                {porEstado && <span className="n">{entero(porEstado[e]?.cantidad ?? 0)}</span>}
              </button>
            ))}
          </div>
        </div>

        {lista.error ? (
          <ErrorState error={lista.error} onRetry={lista.recargar} servicio="Consulta de vales" />
        ) : !lista.data ? (
          <Skeleton filas={8} columnas="1.1fr .7fr 1.2fr 1fr .6fr .6fr .6fr" />
        ) : lista.data.content.length === 0 ? (
          <Empty icono={<SearchX size={20} />} titulo={hayFiltros ? "Ningún vale coincide" : "Aún no hay vales"} texto={hayFiltros ? `Prueba con otro texto o quita ${limpio(q) ? "la búsqueda y " : ""}los filtros.` : "Cuando se emita el primero aparecerá aquí."}>
            {hayFiltros && <button className="btn" onClick={() => { setTexto(""); router.replace(ruta, { scroll: false }); }}>Quitar filtros</button>}
          </Empty>
        ) : (
          <div style={{ opacity: lista.actualizando ? 0.6 : 1, transition: "opacity 120ms ease" }}>
            <TablaVales vales={lista.data.content} />
          </div>
        )}

        {lista.data && total > 0 && (
          <div className="pager">
            <span className="num" aria-live="polite">{desde}–{hasta} de {entero(total)}</span>
            <div className="push">
              <button className="btn sm" disabled={pagina === 0} onClick={() => poner({ p: pagina - 1 })} aria-label="Página anterior"><ChevronLeft size={15} /></button>
              <span className="num">Página {pagina + 1} de {Math.max(1, paginas)}</span>
              <button className="btn sm" disabled={pagina + 1 >= paginas} onClick={() => poner({ p: pagina + 1 })} aria-label="Página siguiente"><ChevronRight size={15} /></button>
            </div>
          </div>
        )}
      </section>
    </>
  );
}

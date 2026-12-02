"use client";
import { ArrowUpDown, ChevronLeft, ChevronRight, Search, SearchX, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { base, http, qs } from "@/lib/api";
import { ESTADOS, type EstadoCodigo } from "@/lib/estados";
import { entero, limpio, titulo } from "@/lib/format";
import { useConsulta, useRetraso } from "@/lib/hooks";
import { camposVale, coincide, useIndiceVales } from "@/lib/indice";
import { useResumen } from "@/lib/resumen";
import type { Opcion, Pagina, Vale } from "@/lib/types";
import { type CampoOrden, type Orden, TablaVales } from "@/components/TablaVales";
import { Empty, ErrorState, PageHead, Skeleton } from "@/components/ui";

const TAM = 12;
const ESTADOS_TODOS: EstadoCodigo[] = [0, 1, 2, 3, 4];

/** Maneras de ordenar que se ofrecen en el selector (cada columna también ordena al pulsar su encabezado). */
const OPCIONES_ORDEN: { campo: CampoOrden; dir: "asc" | "desc"; texto: string }[] = [
  { campo: "fechaEmision", dir: "desc", texto: "Más recientes" },
  { campo: "fechaEmision", dir: "asc", texto: "Más antiguos" },
  { campo: "importe", dir: "desc", texto: "Mayor importe" },
  { campo: "importe", dir: "asc", texto: "Menor importe" },
  { campo: "cantidad", dir: "desc", texto: "Más galones" },
  { campo: "proveedor", dir: "asc", texto: "Grifo (A–Z)" },
  { campo: "trabajador", dir: "asc", texto: "Trabajador (A–Z)" },
  { campo: "estadoVale", dir: "asc", texto: "Por estado" },
  { campo: "codigoVale", dir: "asc", texto: "Código" },
];
const CAMPOS_ORDEN = new Set<string>(OPCIONES_ORDEN.map((o) => o.campo));
/** Al pulsar por primera vez una columna: texto de A a Z, números y fechas de mayor a menor. */
const DIR_INICIAL: Record<CampoOrden, "asc" | "desc"> = { fechaEmision: "desc", importe: "desc", cantidad: "desc", proveedor: "asc", trabajador: "asc", estadoVale: "asc", codigoVale: "asc" };
const NOMBRE_CAMPO: Record<CampoOrden, string> = { fechaEmision: "Emisión", importe: "Importe", cantidad: "Galones", proveedor: "Grifo", trabajador: "Trabajador", estadoVale: "Estado", codigoVale: "Código" };
const COLACION = new Intl.Collator("es", { sensitivity: "base", numeric: true });
const ORDEN_REMOTO = new Set<string>(["fechaEmision", "importe", "codigoVale"]);

function comparar(a: Vale, b: Vale, o: Orden): number {
  const num = (x: number | null | undefined, y: number | null | undefined) => (x == null ? (y == null ? 0 : 1) : y == null ? -1 : x - y);
  let r = 0;
  switch (o.campo) {
    case "fechaEmision": r = (a.fechaEmision ?? "").localeCompare(b.fechaEmision ?? ""); break;
    case "importe": r = num(a.importe, b.importe); break;
    case "cantidad": r = num(a.cantidadConsumida ?? a.cantidadEmitida, b.cantidadConsumida ?? b.cantidadEmitida); break;
    case "proveedor": r = COLACION.compare(limpio(a.proveedor), limpio(b.proveedor)); break;
    case "trabajador": r = COLACION.compare(limpio(a.trabajador), limpio(b.trabajador)); break;
    case "estadoVale": r = a.estadoVale - b.estadoVale; break;
    case "codigoVale": r = COLACION.compare(a.codigoVale, b.codigoVale); break;
  }
  // Los vacíos van siempre al final, sea cual sea el sentido.
  const vacio = (v: Vale) => (o.campo === "importe" ? v.importe == null : o.campo === "cantidad" ? (v.cantidadConsumida ?? v.cantidadEmitida) == null : false);
  if (vacio(a) !== vacio(b)) return vacio(a) ? 1 : -1;
  if (r !== 0) return o.dir === "asc" ? r : -r;
  // desempate estable: lo más reciente primero
  return (b.fechaEmision ?? "").localeCompare(a.fechaEmision ?? "") || a.codigoVale.localeCompare(b.codigoVale);
}

export function Listado() {
  const router = useRouter();
  const ruta = usePathname();
  const params = useSearchParams();
  const { porEstado } = useResumen();

  const estado = params.get("estado") ?? "";
  const zonal = params.get("zonal") ?? "";
  const proveedor = params.get("proveedor") ?? "";
  const pagina = Math.max(0, Number(params.get("p") ?? 0) || 0);
  const campoUrl = params.get("orden") ?? "";
  const orden: Orden = {
    campo: (CAMPOS_ORDEN.has(campoUrl) ? campoUrl : "fechaEmision") as CampoOrden,
    dir: params.get("dir") === "asc" ? "asc" : params.get("dir") === "desc" ? "desc" : DIR_INICIAL[(CAMPOS_ORDEN.has(campoUrl) ? campoUrl : "fechaEmision") as CampoOrden],
  };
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

  /** Cambia el orden (al pulsar un encabezado) o lo fija (desde el selector). Lo habitual —más recientes— no ensucia la URL. */
  const ordenar = (campo: CampoOrden, dir?: "asc" | "desc") => {
    const nuevo = dir ?? (campo === orden.campo ? (orden.dir === "asc" ? "desc" : "asc") : DIR_INICIAL[campo]);
    const porDefecto = campo === "fechaEmision" && nuevo === "desc";
    poner({ orden: porDefecto ? null : campo, dir: porDefecto ? null : nuevo });
  };
  /** Quita búsqueda y filtros pero respeta el orden elegido. */
  const limpiar = () => {
    setTexto("");
    const n = new URLSearchParams();
    if (params.get("orden")) n.set("orden", params.get("orden")!);
    if (params.get("dir")) n.set("dir", params.get("dir")!);
    router.replace(`${ruta}${n.size ? `?${n}` : ""}`, { scroll: false });
  };

  // El texto escrito se vuelca a la URL cuando termina el retraso.
  useEffect(() => {
    if ((params.get("q") ?? "") !== q) poner({ q: q || null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const zonales = useConsulta(() => http<Opcion[]>(`${base("api")}/api/catalogos/zonales`), []);
  const grifos = useConsulta(() => http<{ ruc: string; razonSocial: string }[]>(`${base("api")}/api/catalogos/proveedores`), []);
  // Búsqueda inmediata: con todos los vales en memoria se filtra en cada tecla, sin esperar al servidor.
  const indice = useIndiceVales();
  const local = indice.completo;
  const busca = texto.trim();
  const coincidencias = useMemo(
    () =>
      local
        ? indice.vales
            .filter((v) => (!estado || String(v.estadoVale) === estado) && (!zonal || v.codZonal === zonal) && (!proveedor || v.codProveedor === proveedor) && coincide(camposVale(v), busca))
            .sort((a, b) => comparar(a, b, orden))
        : [],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [local, indice.vales, estado, zonal, proveedor, busca, orden.campo, orden.dir],
  );
  const remota = useConsulta(
    () => http<Pagina<Vale>>(`${base("api")}/api/vales${qs({ estado, zonal, proveedor, q, page: pagina, size: TAM, sort: ORDEN_REMOTO.has(orden.campo) ? orden.campo : "fechaEmision", dir: ORDEN_REMOTO.has(orden.campo) ? orden.dir : "desc" })}`),
    [estado, zonal, proveedor, q, pagina, orden.campo, orden.dir],
    { activo: !local },
  );
  const ultimaPag = Math.max(0, Math.ceil(coincidencias.length / TAM) - 1);
  const pag = local ? Math.min(pagina, ultimaPag) : pagina;
  const lista = local
    ? { data: { content: coincidencias.slice(pag * TAM, (pag + 1) * TAM), totalElements: coincidencias.length, totalPages: Math.ceil(coincidencias.length / TAM) } as Pagina<Vale>, error: undefined, actualizando: false, recargar: () => void 0 }
    : remota;

  const total = lista.data?.totalElements ?? 0;
  const paginas = lista.data?.totalPages ?? 0;
  const hayFiltros = !!(estado || zonal || proveedor || busca);
  const desde = total === 0 ? 0 : pag * TAM + 1;
  const hasta = Math.min(total, (pag + 1) * TAM);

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
          <div className="field" style={{ minWidth: 185 }}>
            <label className="sr-only" htmlFor="orden">Ordenar por</label>
            <div className="input-icon">
              <ArrowUpDown size={15} aria-hidden />
              <select id="orden" className="select" value={`${orden.campo}:${orden.dir}`} onChange={(e) => { const [c, d] = e.target.value.split(":"); ordenar(c as CampoOrden, d as "asc" | "desc"); }}>
                {OPCIONES_ORDEN.map((o) => <option key={`${o.campo}:${o.dir}`} value={`${o.campo}:${o.dir}`}>{o.texto}</option>)}
                {!OPCIONES_ORDEN.some((o) => o.campo === orden.campo && o.dir === orden.dir) && (
                  <option value={`${orden.campo}:${orden.dir}`}>{NOMBRE_CAMPO[orden.campo]} {orden.dir === "asc" ? "↑" : "↓"}</option>
                )}
              </select>
            </div>
          </div>
          {hayFiltros && (
            <button className="btn ghost sm" onClick={limpiar}>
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
          <Empty icono={<SearchX size={20} />} titulo={hayFiltros ? "Ningún vale coincide" : "Aún no hay vales"} texto={hayFiltros ? `Prueba con otro texto o quita ${limpio(busca) ? "la búsqueda y " : ""}los filtros.` : "Cuando se emita el primero aparecerá aquí."}>
            {hayFiltros && <button className="btn" onClick={limpiar}>Quitar filtros</button>}
          </Empty>
        ) : (
          <div className={busca ? "filtrando" : undefined} style={{ opacity: lista.actualizando ? 0.6 : 1, transition: "opacity 120ms ease" }}>
            <TablaVales vales={lista.data.content} resaltar={busca} orden={orden} onOrden={(c) => ordenar(c)} />
          </div>
        )}

        {lista.data && total > 0 && (
          <div className="pager">
            <span className="num" aria-live="polite">{busca ? `${entero(total)} ${total === 1 ? "coincidencia" : "coincidencias"}` : `${desde}–${hasta} de ${entero(total)}`}</span>
            <div className="push">
              <button className="btn sm" disabled={pag === 0} onClick={() => poner({ p: pag - 1 })} aria-label="Página anterior"><ChevronLeft size={15} /></button>
              <span className="num">Página {pag + 1} de {Math.max(1, paginas)}</span>
              <button className="btn sm" disabled={pag + 1 >= paginas} onClick={() => poner({ p: pag + 1 })} aria-label="Página siguiente"><ChevronRight size={15} /></button>
            </div>
          </div>
        )}
      </section>
    </>
  );
}

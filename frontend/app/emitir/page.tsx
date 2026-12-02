"use client";
import { ArrowRight, CheckCircle2, FilePlus2, Plus } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { base, http } from "@/lib/api";
import { limpio, numero, soles, titulo } from "@/lib/format";
import { useConsulta } from "@/lib/hooks";
import { avisarCambio } from "@/lib/resumen";
import type { CatalogosEmision, SolicitudEmision, ValeEmitido } from "@/lib/types";
import { Recorrido } from "@/components/Recorrido";
import { useTicket } from "@/components/Ticket";
import { ErrorState, Field, PageHead, Spinner } from "@/components/ui";

interface Form {
  zonal: string; localidad: string; proveedor: string; contrato: string; trabajador: string;
  centro: string; unidad: string; suministro: string; cantidad: string; precio: string; observacion: string;
}
const VACIO: Form = { zonal: "", localidad: "", proveedor: "", contrato: "", trabajador: "", centro: "", unidad: "", suministro: "", cantidad: "", precio: "", observacion: "" };

const aNumero = (s: string) => (s.trim() === "" ? null : Number(s.replace(",", ".")));
const decimalValido = (s: string) => s.trim() === "" || /^\d{1,12}([.,]\d{1,2})?$/.test(s.trim());

export default function Emitir() {
  const cat = useConsulta(() => http<CatalogosEmision>(`${base("emision")}/api/emision/catalogos`), []);
  const { abrir } = useTicket();
  const [f, setF] = useState<Form>(VACIO);
  const [intento, setIntento] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [errorServicio, setErrorServicio] = useState<string>();
  const [hecho, setHecho] = useState<{ vale: ValeEmitido; grifo: string; trabajador: string; cantidad: number | null; precio: number | null; lugar: string }>();

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((p) => ({ ...p, [k]: v }));

  const localidades = useMemo(() => cat.data?.localidades.filter((l) => l.codigoZonal === f.zonal) ?? [], [cat.data, f.zonal]);
  const contratos = useMemo(() => cat.data?.contratos.filter((c) => c.codigoProveedor === f.proveedor) ?? [], [cat.data, f.proveedor]);

  const errores: Partial<Record<keyof Form, string>> = {};
  if (!f.zonal) errores.zonal = "Elige la zonal.";
  if (!f.localidad) errores.localidad = f.zonal ? "Elige la localidad." : "Primero elige la zonal.";
  if (!f.proveedor) errores.proveedor = "Elige el grifo.";
  if (!f.trabajador) errores.trabajador = "Elige quién recibirá el vale.";
  if (f.cantidad.trim() === "") errores.cantidad = "Escribe cuántos galones autorizas.";
  else if (!decimalValido(f.cantidad)) errores.cantidad = "Usa un número con hasta 2 decimales.";
  else if (!aNumero(f.cantidad)) errores.cantidad = "La cantidad debe ser mayor que cero.";
  if (f.precio.trim() === "") errores.precio = "Escribe el precio de referencia por galón.";
  else if (!decimalValido(f.precio)) errores.precio = "Usa un número con hasta 2 decimales.";
  else if (!aNumero(f.precio)) errores.precio = "El precio debe ser mayor que cero.";
  if (f.suministro.length > 15) errores.suministro = "Máximo 15 caracteres.";
  const mostrar = (k: keyof Form) => (intento ? errores[k] : undefined);

  const cantidad = aNumero(f.cantidad);
  const precio = aNumero(f.precio);
  const estimado = cantidad != null && precio != null && !isNaN(cantidad) && !isNaN(precio) ? cantidad * precio : null;

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setIntento(true);
    setErrorServicio(undefined);
    if (Object.keys(errores).length) {
      document.querySelector<HTMLElement>("[aria-invalid='true']")?.focus();
      return;
    }
    const cuerpo: SolicitudEmision = {
      codigoZonal: f.zonal, codigoLocalidad: f.localidad, codigoProveedor: f.proveedor, codigoTrabajador: f.trabajador,
      contrato: f.contrato, suministro: f.suministro.trim(), cantidad, precio, centroCosto: f.centro,
      unidad: f.unidad ? Number(f.unidad) : null, observacion: f.observacion.trim(), usuario: "",
    };
    setEnviando(true);
    try {
      const v = await http<ValeEmitido>(`${base("emision")}/api/vales`, { method: "POST", json: cuerpo });
      setHecho({
        vale: v,
        grifo: titulo(cat.data?.proveedores.find((p) => p.codigo === f.proveedor)?.descripcion),
        trabajador: titulo(cat.data?.trabajadores.find((t) => t.codigo === f.trabajador)?.descripcion),
        cantidad, precio,
        lugar: `${titulo(cat.data?.zonales.find((z) => z.codigo === f.zonal)?.descripcion)} · ${titulo(localidades.find((l) => l.codigo === f.localidad)?.descripcion)}`,
      });
      avisarCambio();
      toast.success(`Vale ${v.codigo} emitido`);
    } catch (err) {
      setErrorServicio(err instanceof Error ? err.message : "No se pudo emitir el vale.");
    } finally {
      setEnviando(false);
    }
  }

  function otro() {
    setHecho(undefined);
    setIntento(false);
    // Conserva zonal y grifo: quien emite varios vales suele repetirlos.
    setF((p) => ({ ...VACIO, zonal: p.zonal, localidad: p.localidad, proveedor: p.proveedor, contrato: p.contrato }));
  }

  if (hecho) {
    return (
      <>
        <PageHead titulo="Emitir un vale" />
        <section className="panel" style={{ maxWidth: 560 }} aria-live="polite">
          <div className="panel-body stack" style={{ gap: 14 }}>
            <div className="row" style={{ color: "var(--ok)" }}><CheckCircle2 size={20} aria-hidden /><b>Vale emitido</b></div>
            <div className="ticket">
              <div className="ticket-top">
                <div className="ticket-code">{hecho.vale.codigo}</div>
                <div className="ticket-meta">Emitido, esperando autorización de la jefatura</div>
              </div>
              <div className="perf" aria-hidden />
              <div className="ticket-mid">
                <dl className="kv">
                  <dt>Lugar</dt><dd>{hecho.lugar}</dd>
                  <dt>Grifo</dt><dd>{hecho.grifo}</dd>
                  <dt>Trabajador</dt><dd>{hecho.trabajador}</dd>
                  {hecho.cantidad != null && (<><dt>Cantidad</dt><dd className="num">{numero(hecho.cantidad)} gal{hecho.precio != null && ` × ${soles(hecho.precio)} = ${soles(hecho.cantidad * hecho.precio)}`}</dd></>)}
                </dl>
              </div>
            </div>
            <div className="row">
              <button className="btn primary" onClick={otro}><Plus size={16} aria-hidden /> Emitir otro</button>
              <button className="btn" onClick={() => abrir(hecho.vale.codigo)}>Ver ficha</button>
              <Link className="btn ghost" href="/autorizar">Ir a autorizar <ArrowRight size={15} aria-hidden /></Link>
            </div>
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      <PageHead titulo="Emitir un vale" texto="Registra un vale nuevo. Quedará emitido y la jefatura de la zonal podrá autorizarlo." />
      <div className="stack" style={{ maxWidth: 820, marginBottom: 16 }}><Recorrido actual="emitir" /></div>
      {cat.error ? (
        <div className="panel"><ErrorState error={cat.error} onRetry={cat.recargar} servicio="Emisión de vales" /></div>
      ) : (
        <form className="panel" onSubmit={enviar} noValidate style={{ maxWidth: 820 }} aria-busy={cat.cargando}>
          <div className="panel-head"><h2>Datos del vale</h2><span className="sub">Los campos con * son obligatorios</span></div>
          <div className="panel-body stack" style={{ gap: 22 }}>
            {errorServicio && <div className="callout bad" role="alert"><div><b>No se emitió.</b> {errorServicio}</div></div>}

            <div className="grid-form">
              <Field label="Zonal *" htmlFor="zonal" error={mostrar("zonal")}>
                <select id="zonal" className="select" value={f.zonal} aria-invalid={!!mostrar("zonal")} disabled={cat.cargando}
                  onChange={(e) => setF((p) => ({ ...p, zonal: e.target.value, localidad: "" }))}>
                  <option value="">{cat.cargando ? "Cargando…" : "Elige la zonal"}</option>
                  {cat.data?.zonales.map((z) => <option key={z.codigo} value={z.codigo}>{titulo(z.descripcion)}</option>)}
                </select>
              </Field>
              <Field label="Localidad *" htmlFor="localidad" error={mostrar("localidad")}>
                <select id="localidad" className="select" value={f.localidad} disabled={!f.zonal} aria-invalid={!!mostrar("localidad")} onChange={(e) => set("localidad", e.target.value)}>
                  <option value="">{f.zonal ? "Elige la localidad" : "Primero la zonal"}</option>
                  {localidades.map((l) => <option key={l.codigo} value={l.codigo}>{titulo(l.descripcion)}</option>)}
                </select>
              </Field>
              <Field label="Grifo *" htmlFor="proveedor" error={mostrar("proveedor")}>
                <select id="proveedor" className="select" value={f.proveedor} disabled={cat.cargando} aria-invalid={!!mostrar("proveedor")}
                  onChange={(e) => setF((p) => ({ ...p, proveedor: e.target.value, contrato: "" }))}>
                  <option value="">{cat.cargando ? "Cargando…" : "Elige el grifo"}</option>
                  {cat.data?.proveedores.map((p) => <option key={p.codigo} value={p.codigo}>{titulo(p.descripcion)} · {p.codigo}</option>)}
                </select>
              </Field>
              <Field label="Contrato" htmlFor="contrato" hint={f.proveedor && contratos.length === 0 ? "Este grifo no tiene contratos registrados." : "Opcional"}>
                <select id="contrato" className="select" value={f.contrato} disabled={contratos.length === 0} onChange={(e) => set("contrato", e.target.value)}>
                  <option value="">Sin contrato</option>
                  {contratos.map((c) => <option key={c.codigo} value={c.codigo}>{c.descripcion}</option>)}
                </select>
              </Field>
              <Field label="Trabajador *" htmlFor="trabajador" error={mostrar("trabajador")} className="span-2">
                <select id="trabajador" className="select" value={f.trabajador} disabled={cat.cargando} aria-invalid={!!mostrar("trabajador")} onChange={(e) => set("trabajador", e.target.value)}>
                  <option value="">{cat.cargando ? "Cargando…" : "Elige quién recibirá el vale"}</option>
                  {cat.data?.trabajadores.map((t) => <option key={t.codigo} value={t.codigo}>{titulo(t.descripcion)} · DNI {t.codigo}</option>)}
                </select>
              </Field>
            </div>

            <div className="grid-form">
              <Field label="Cantidad (galones) *" htmlFor="cantidad" error={mostrar("cantidad")} hint="Hasta 2 decimales">
                <input id="cantidad" className="input num" inputMode="decimal" autoComplete="off" value={f.cantidad} aria-invalid={!!mostrar("cantidad")} onChange={(e) => set("cantidad", e.target.value)} placeholder="Ej. 12,5" />
              </Field>
              <Field label="Precio por galón (S/) *" htmlFor="precio" error={mostrar("precio")} hint="Precio de referencia del contrato">
                <input id="precio" className="input num" inputMode="decimal" autoComplete="off" value={f.precio} aria-invalid={!!mostrar("precio")} onChange={(e) => set("precio", e.target.value)} placeholder="Ej. 16,80" />
              </Field>
              <Field label="Centro de costo" htmlFor="centro" hint="Opcional">
                <select id="centro" className="select" value={f.centro} onChange={(e) => set("centro", e.target.value)}>
                  <option value="">Ninguno</option>
                  {cat.data?.centrosCosto.map((c) => <option key={c.codigo} value={c.codigo}>{titulo(c.descripcion)}</option>)}
                </select>
              </Field>
              <Field label="Unidad móvil" htmlFor="unidad" hint="Opcional">
                <select id="unidad" className="select" value={f.unidad} onChange={(e) => set("unidad", e.target.value)}>
                  <option value="">Ninguna</option>
                  {cat.data?.unidades.map((u) => <option key={u.codigo} value={u.codigo}>{titulo(u.descripcion)}</option>)}
                </select>
              </Field>
              <Field label="Suministro" htmlFor="suministro" error={mostrar("suministro")} hint="Opcional. Usa un código ya registrado: con uno desconocido el vale puede no aparecer en Autorizar">
                <input id="suministro" className="input code" value={f.suministro} aria-invalid={!!mostrar("suministro")} onChange={(e) => set("suministro", e.target.value)} autoComplete="off" />
              </Field>
              <Field label="Observación" htmlFor="obs" className="span-2">
                <textarea id="obs" className="textarea" value={f.observacion} onChange={(e) => set("observacion", e.target.value)} />
              </Field>
            </div>
          </div>
          <div className="toolbar" style={{ borderTop: "1px solid var(--line)", borderBottom: 0 }}>
            <div className="grow muted num" aria-live="polite">
              {estimado != null ? <>Importe estimado: <b style={{ color: "var(--ink)", fontWeight: 600 }}>{soles(estimado)}</b></> : limpio("Se calcula con cantidad y precio.")}
            </div>
            <button className="btn primary lg" type="submit" disabled={enviando || cat.cargando}>
              {enviando ? <Spinner /> : <FilePlus2 size={17} aria-hidden />} {enviando ? "Emitiendo…" : "Emitir vale"}
            </button>
          </div>
        </form>
      )}
    </>
  );
}

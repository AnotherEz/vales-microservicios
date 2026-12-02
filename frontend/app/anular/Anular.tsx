"use client";
import { Ban, CheckCircle2, Search } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ApiError, base, http } from "@/lib/api";
import { fechaHora, limpio, numero, soles, titulo } from "@/lib/format";
import { avisarCambio } from "@/lib/resumen";
import type { ValeAnular } from "@/lib/types";
import { ConfirmButton } from "@/components/ConfirmButton";
import { Badge, Callout, ErrorState, Field, PageHead, Spinner } from "@/components/ui";

export function Anular() {
  const params = useSearchParams();
  const inicial = params.get("codigo") ?? "";
  const [codigo, setCodigo] = useState(inicial);
  const [vale, setVale] = useState<ValeAnular>();
  const [buscando, setBuscando] = useState(false);
  const [errorBusqueda, setErrorBusqueda] = useState<ApiError>();
  const [motivo, setMotivo] = useState("");
  const [intento, setIntento] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [errorEnvio, setErrorEnvio] = useState<string>();
  const [hecho, setHecho] = useState(false);

  async function buscar(c = codigo) {
    const limpioCodigo = c.trim();
    if (!limpioCodigo) return;
    setBuscando(true);
    setErrorBusqueda(undefined);
    setVale(undefined);
    setHecho(false);
    setMotivo("");
    setIntento(false);
    setErrorEnvio(undefined);
    try {
      setVale(await http<ValeAnular>(`${base("anular")}/api/vales/${encodeURIComponent(limpioCodigo)}`));
    } catch (e) {
      setErrorBusqueda(e as ApiError);
    } finally {
      setBuscando(false);
    }
  }

  useEffect(() => {
    if (inicial) buscar(inicial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inicial]);

  const anulable = vale && (vale.estado_vale === 0 || vale.estado_vale === 1);
  const errorMotivo = motivo.trim().length < 5 ? "Cuéntanos por qué se anula (mínimo 5 caracteres)." : undefined;

  async function anular() {
    if (!vale) return;
    setIntento(true);
    setErrorEnvio(undefined);
    if (errorMotivo) return document.getElementById("motivo")?.focus();
    setEnviando(true);
    try {
      await http(`${base("anular")}/api/vales/${encodeURIComponent(vale.codigo_vale)}/anular`, { method: "PATCH", json: { motivo: motivo.trim() } });
      setHecho(true);
      toast.success(`Vale ${vale.codigo_vale} anulado`);
      avisarCambio();
      setVale(await http<ValeAnular>(`${base("anular")}/api/vales/${encodeURIComponent(vale.codigo_vale)}`));
    } catch (e) {
      setErrorEnvio(e instanceof Error ? e.message : "No se pudo anular el vale.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <>
      <PageHead titulo="Anular un vale" texto="Da de baja un vale emitido o autorizado. El motivo queda registrado y la acción no se puede deshacer." />
      <div className="stack" style={{ maxWidth: 760 }}>
        <form className="finder" onSubmit={(e) => { e.preventDefault(); buscar(); }}>
          <Field label="Código del vale" htmlFor="codigo">
            <div className="input-icon"><Search size={16} aria-hidden /><input id="codigo" className="input code" value={codigo} onChange={(e) => setCodigo(e.target.value)} autoComplete="off" spellCheck={false} placeholder="2026110001" /></div>
          </Field>
          <button className="btn" type="submit" disabled={!codigo.trim() || buscando}>{buscando ? <Spinner /> : <Search size={15} aria-hidden />} Buscar</button>
        </form>

        {errorBusqueda && (errorBusqueda.status === 404
          ? <Callout tono="warn">No existe ningún vale con el código <span className="mono">{codigo.trim()}</span>. Revisa que esté completo.</Callout>
          : <div className="panel"><ErrorState error={errorBusqueda} onRetry={() => buscar()} servicio="Anulación" /></div>)}

        {vale && (
          <section className="confirm-box stack" style={{ gap: 18 }} aria-live="polite">
            <div className="row" style={{ justifyContent: "space-between" }}>
              <div>
                <div className="ticket-code" style={{ fontSize: 22 }}>{vale.codigo_vale}</div>
                <div className="muted" style={{ marginTop: 4 }}>{titulo(vale.razon_social)} · {titulo(vale.nom_localidad)}</div>
              </div>
              <Badge estado={vale.estado_vale} />
            </div>
            <dl className="kv">
              <dt>Cantidad</dt><dd className="num">{numero(vale.cantidad_emitida)} gal{vale.precio != null && ` × ${soles(vale.precio)}`}</dd>
              <dt>Emitido</dt><dd>{fechaHora(vale.fecha_emision)}</dd>
              {vale.estado_vale === 4 && (<><dt>Anulado</dt><dd>{fechaHora(vale.fecha_anulacion)}{vale.observacion_anulacion && <span className="sub">{limpio(vale.observacion_anulacion)}</span>}</dd></>)}
            </dl>

            {hecho ? (
              <Callout tono="ok" icono={<CheckCircle2 size={16} />}><b>Vale anulado.</b> Ya no aparecerá para autorizar ni atender.</Callout>
            ) : vale.estado_vale === 4 ? (
              <Callout tono="warn">Este vale ya estaba anulado.</Callout>
            ) : !anulable ? (
              <Callout tono="warn"><b>No se puede anular.</b> El vale ya fue {vale.estado_vale === 2 ? "atendido en el grifo" : "usado"}; solo los emitidos o autorizados pueden darse de baja.</Callout>
            ) : (
              <div className="stack" style={{ gap: 14 }}>
                <Field label="Motivo de la anulación" htmlFor="motivo" error={intento ? errorMotivo : undefined} hint="Quedará registrado junto al vale.">
                  <textarea id="motivo" className="textarea" value={motivo} onChange={(e) => setMotivo(e.target.value)} aria-invalid={intento && !!errorMotivo} maxLength={250} />
                </Field>
                {errorEnvio && <Callout tono="bad"><b>No se anuló.</b> {errorEnvio}</Callout>}
                <div className="row">
                  <ConfirmButton className="btn danger" confirmar="Sí, anular definitivamente" onConfirm={anular} disabled={enviando}>{enviando ? <Spinner /> : <Ban size={16} aria-hidden />} Anular vale</ConfirmButton>
                </div>
              </div>
            )}
          </section>
        )}
      </div>
    </>
  );
}

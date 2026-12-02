"use client";
import { RotateCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { base } from "@/lib/api";
import { SERVICIOS } from "@/lib/servicios";
import { PageHead } from "@/components/ui";

type Estado = { s: "ok" | "down" | "..."; ms?: number; http?: number };

async function sondear(id: (typeof SERVICIOS)[number]): Promise<Estado> {
  const t0 = performance.now();
  try {
    const r = await fetch(`${base(id.id)}${id.salud}`, { cache: "no-store", credentials: "same-origin", redirect: "manual" });
    const ms = Math.round(performance.now() - t0);
    // 401/403 en los servicios con sesión significan "vivo, pide ingreso". 502/503/504 los pone el proxy cuando el servicio no responde.
    const vivo = r.status < 500 && r.type !== "error";
    return { s: vivo ? "ok" : "down", ms, http: r.status };
  } catch {
    return { s: "down" };
  }
}

export default function Servicios() {
  const [est, setEst] = useState<Record<string, Estado>>({});
  const [revisando, setRevisando] = useState(false);

  const revisar = useCallback(async () => {
    setRevisando(true);
    setEst(Object.fromEntries(SERVICIOS.map((s) => [s.id, { s: "..." as const }])));
    await Promise.all(SERVICIOS.map(async (s) => { const r = await sondear(s); setEst((p) => ({ ...p, [s.id]: r })); }));
    setRevisando(false);
  }, []);
  useEffect(() => { revisar(); }, [revisar]);

  const vivos = SERVICIOS.filter((s) => est[s.id]?.s === "ok").length;
  const listos = Object.values(est).every((e) => e.s !== "...") && Object.keys(est).length > 0;

  return (
    <>
      <PageHead titulo="Servicios" texto="Cada pantalla de esta aplicación habla con uno de estos microservicios. Aquí se ve si están respondiendo.">
        <button className="btn" onClick={revisar} disabled={revisando}><RotateCw size={15} aria-hidden /> Volver a revisar</button>
      </PageHead>
      <section className="panel" aria-labelledby="h-svc">
        <div className="panel-head">
          <h2 id="h-svc">Microservicios</h2>
          <span className="sub num" aria-live="polite">{listos ? `${vivos} de ${SERVICIOS.length} responden` : "Revisando…"}</span>
        </div>
        <div role="list">
          {SERVICIOS.map((s) => {
            const e = est[s.id];
            return (
              <div className="svc-row" role="listitem" key={s.id}>
                <span className="svc-dot" data-s={e?.s === "ok" ? "ok" : e?.s === "down" ? "down" : undefined} aria-hidden />
                <div><b>{s.nombre}</b><span className="sub">{s.funcion}{s.sesion && " · con inicio de sesión propio"}</span></div>
                <span className="port mono muted">:{s.puerto}</span>
                <span className="ms">{!e || e.s === "..." ? "…" : e.s === "ok" ? `${e.ms} ms` : "sin respuesta"}</span>
                <span className="sr-only">{e?.s === "ok" ? "Responde" : e?.s === "down" ? "No responde" : "Revisando"}</span>
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}

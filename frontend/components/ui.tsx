import { AlertTriangle, RotateCw } from "lucide-react";
import type { ReactNode } from "react";
import { ESTADOS, type EstadoCodigo } from "@/lib/estados";
import type { ApiError } from "@/lib/api";

export function Badge({ estado }: { estado: number | null | undefined }) {
  const e = (estado ?? 0) as EstadoCodigo;
  return (
    <span className="badge" data-e={e}>
      {ESTADOS[e]?.label ?? `Estado ${estado}`}
    </span>
  );
}

export function PageHead({ titulo, texto, children }: { titulo: string; texto?: string; children?: ReactNode }) {
  return (
    <header className="page-head">
      <div>
        <h1>{titulo}</h1>
        {texto && <p>{texto}</p>}
      </div>
      {children && <div className="page-actions">{children}</div>}
    </header>
  );
}

export function Field({ label, hint, error, children, className, htmlFor }: { label: string; hint?: string; error?: string; children: ReactNode; className?: string; htmlFor?: string }) {
  return (
    <div className={`field ${className ?? ""}`}>
      <label htmlFor={htmlFor}>{label}</label>
      {children}
      {error ? (
        <span className="err" role="alert">
          <AlertTriangle size={14} style={{ marginTop: 2, flex: "none" }} aria-hidden /> {error}
        </span>
      ) : (
        hint && <span className="hint">{hint}</span>
      )}
    </div>
  );
}

export function Skeleton({ filas = 5, columnas = "1.2fr 1fr 1fr .6fr" }: { filas?: number; columnas?: string }) {
  return (
    <div aria-busy="true" aria-label="Cargando">
      {Array.from({ length: filas }).map((_, i) => (
        <div className="skel-row" key={i} style={{ gridTemplateColumns: columnas }}>
          {columnas.split(" ").map((_, j) => (
            <div className="skel" key={j} style={{ height: 14, width: j === 0 ? "80%" : `${55 + ((i * 17 + j * 23) % 40)}%` }} />
          ))}
        </div>
      ))}
    </div>
  );
}

export function Empty({ icono, titulo, texto, children, centrado }: { icono: ReactNode; titulo: string; texto?: string; children?: ReactNode; centrado?: boolean }) {
  return (
    <div className={`empty ${centrado ? "center" : ""}`}>
      <div className="glyph" aria-hidden>
        {icono}
      </div>
      <h3>{titulo}</h3>
      {texto && <p>{texto}</p>}
      {children}
    </div>
  );
}

export function ErrorState({ error, onRetry, servicio }: { error: ApiError | Error; onRetry?: () => void; servicio?: string }) {
  const sinConexion = "status" in error && (error.status === 502 || error.status === 503 || error.status === 0 || error.status === 504);
  return (
    <div className="empty">
      <div className="glyph" aria-hidden style={{ background: "var(--bad-bg)", color: "var(--bad)" }}>
        <AlertTriangle size={20} />
      </div>
      <h3>{sinConexion ? `No se pudo conectar${servicio ? ` con ${servicio}` : ""}` : "Algo salió mal"}</h3>
      <p>{sinConexion ? "El servicio no responde. Comprueba que esté encendido (run-all.sh status) y vuelve a intentarlo." : error.message}</p>
      {onRetry && (
        <button className="btn" onClick={onRetry}>
          <RotateCw size={15} aria-hidden /> Reintentar
        </button>
      )}
    </div>
  );
}

/** Marca en el texto las palabras que el usuario está buscando (sin importar tildes ni mayúsculas). */
export function Resaltar({ texto, q }: { texto: string; q?: string }) {
  const palabras = (q ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().split(/\s+/).filter(Boolean);
  if (!palabras.length || !texto) return <>{texto}</>;
  // El texto sin tildes tiene el mismo largo que el original salvo en casos raros; si difiere, no se resalta.
  const plano = texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  if (plano.length !== texto.length) return <>{texto}</>;
  const marcado = new Array<boolean>(texto.length).fill(false);
  for (const p of palabras) {
    for (let i = plano.indexOf(p); i !== -1; i = plano.indexOf(p, i + p.length)) marcado.fill(true, i, i + p.length);
  }
  const partes: { t: string; m: boolean }[] = [];
  for (let i = 0; i < texto.length; i++) {
    const ult = partes[partes.length - 1];
    if (ult && ult.m === marcado[i]) ult.t += texto[i];
    else partes.push({ t: texto[i], m: marcado[i] });
  }
  return <>{partes.map((x, i) => (x.m ? <mark key={i} className="hit">{x.t}</mark> : x.t))}</>;
}

export function Spinner() {
  return <span className="spin" aria-hidden />;
}

export function Callout({ tono, icono, children }: { tono?: "warn" | "bad" | "ok"; icono?: ReactNode; children: ReactNode }) {
  return (
    <div className={`callout ${tono ?? ""}`} role={tono === "bad" ? "alert" : undefined}>
      {icono}
      <div>{children}</div>
    </div>
  );
}

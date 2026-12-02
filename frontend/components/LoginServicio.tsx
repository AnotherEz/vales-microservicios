"use client";
import { LogIn } from "lucide-react";
import { useState } from "react";
import { Field, Spinner } from "./ui";

interface Props {
  titulo: string;
  texto: string;
  demos: { usuario: string; clave: string }[];
  onEntrar: (usuario: string, clave: string) => Promise<void>;
}

/** Acceso de los servicios que tienen sesión propia (autorizar y atención). */
export function LoginServicio({ titulo, texto, demos, onEntrar }: Props) {
  const [usuario, setUsuario] = useState("");
  const [clave, setClave] = useState("");
  const [error, setError] = useState<string>();
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!usuario.trim() || !clave) return setError("Escribe el usuario y la contraseña.");
    setEnviando(true);
    setError(undefined);
    try {
      await onEntrar(usuario.trim(), clave);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo iniciar sesión.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form className="panel login" onSubmit={enviar} noValidate>
      <div className="panel-head"><h2>{titulo}</h2></div>
      <div className="panel-body stack" style={{ gap: 16 }}>
        <p className="muted">{texto}</p>
        <Field label="Usuario" htmlFor="usuario">
          <input id="usuario" className="input code" autoComplete="username" autoCapitalize="none" spellCheck={false} value={usuario} onChange={(e) => setUsuario(e.target.value)} aria-invalid={!!error} />
        </Field>
        <Field label="Contraseña" htmlFor="clave" error={error}>
          <input id="clave" className="input" type="password" autoComplete="current-password" value={clave} onChange={(e) => setClave(e.target.value)} aria-invalid={!!error} />
        </Field>
        <div className="field">
          <span className="label" style={{ fontSize: 12.5, color: "var(--ink-3)" }}>Cuentas de demostración</span>
          <div className="demo-users">
            {demos.map((d) => (
              <button type="button" key={d.usuario} onClick={() => { setUsuario(d.usuario); setClave(d.clave); setError(undefined); }}>{d.usuario}</button>
            ))}
          </div>
        </div>
        <button className="btn primary lg" type="submit" disabled={enviando}>
          {enviando ? <Spinner /> : <LogIn size={16} aria-hidden />} {enviando ? "Entrando…" : "Entrar"}
        </button>
      </div>
    </form>
  );
}

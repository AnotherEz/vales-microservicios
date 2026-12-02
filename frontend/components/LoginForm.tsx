"use client";
import { AlertTriangle, Eye, EyeOff, LogIn } from "lucide-react";
import { useState } from "react";
import { Spinner } from "./ui";

const MENSAJES: Record<string, string> = {
  credenciales: "El correo o la contraseña no son correctos.",
  vacio: "Escribe tu correo y tu contraseña.",
  bloqueo: "Demasiados intentos fallidos. Espera 10 minutos e inténtalo de nuevo.",
  vencida: "Tu sesión venció. Ingresa de nuevo para continuar.",
  sinconfirmar: "Tu correo aún no está confirmado. En Supabase abre Authentication › Users y confirma el usuario (o créalo con Auto Confirm).",
  servicio: "No se pudo verificar tu cuenta ahora mismo. Inténtalo de nuevo en un momento.",
};

export function LoginForm({ error, siguiente, correo }: { error?: string; siguiente: string; correo: boolean }) {
  const [ver, setVer] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const mensaje = error ? MENSAJES[error] ?? MENSAJES.credenciales : undefined;

  return (
    <form method="post" action="/api/acceso" className="auth-form" onSubmit={() => setEnviando(true)} aria-busy={enviando}>
      <input type="hidden" name="siguiente" value={siguiente} />
      <div className="auth-fields">
        {mensaje && (
          <div className="callout bad" role="alert" style={{ padding: "10px 12px" }}>
            <AlertTriangle size={16} aria-hidden style={{ marginTop: 2, flex: "none" }} />
            <div>{mensaje}</div>
          </div>
        )}
        <div className="field">
          <label htmlFor="usuario">{correo ? "Correo" : "Usuario"}</label>
          <input id="usuario" name="usuario" className="input" type={correo ? "email" : "text"} inputMode={correo ? "email" : "text"}
            autoComplete="username" autoCapitalize="none" spellCheck={false} required autoFocus maxLength={120}
            placeholder={correo ? "nombre@correo.com" : "usuario"} aria-invalid={!!mensaje} />
        </div>
        <div className="field">
          <label htmlFor="clave">Contraseña</label>
          <div className="input-icon pw">
            <input id="clave" name="clave" className="input" type={ver ? "text" : "password"} autoComplete="current-password" required maxLength={200} aria-invalid={!!mensaje} />
            <button type="button" className="icon-btn" onClick={() => setVer((v) => !v)} aria-label={ver ? "Ocultar contraseña" : "Mostrar contraseña"} aria-pressed={ver}>
              {ver ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
        </div>
      </div>
      <button className="btn primary lg" type="submit" disabled={enviando}>
        {enviando ? <Spinner /> : <LogIn size={17} aria-hidden />} {enviando ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}

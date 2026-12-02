import { Ban, Receipt, ShieldCheck, FilePlus2, Gauge } from "lucide-react";
import { LoginForm } from "@/components/LoginForm";
import { Escribiendo } from "@/components/Escribiendo";
import { Aparece } from "@/components/Aparece";
import { EscenaLogin } from "@/components/EscenaLogin";

export const metadata = { title: "Ingresar" };
export const dynamic = "force-dynamic";

const PASOS = [
  { Icono: FilePlus2, t: "Emitir", d: "Se crea el vale para un trabajador y un grifo." },
  { Icono: ShieldCheck, t: "Autorizar", d: "La jefatura revisa y aprueba." },
  { Icono: Gauge, t: "Atender", d: "El grifo registra los galones entregados." },
  { Icono: Receipt, t: "Facturar", d: "Se asocia la factura del grifo." },
];

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string; siguiente?: string; vencida?: string }> }) {
  const consulta = await searchParams;
  const correo = !!process.env.SUPABASE_URL && !!(process.env.SUPABASE_PUBLISHABLE_KEY ?? process.env.SUPABASE_ANON_KEY);
  const demoLocal = !correo && process.env.NODE_ENV !== "production";
  const siguiente = consulta.siguiente && /^\/[A-Za-z0-9\-_/]*$/.test(consulta.siguiente) && !consulta.siguiente.startsWith("//") ? consulta.siguiente : "/";
  return (
    <main className="auth">
      <section className="auth-brand" aria-label="Sobre el sistema">
        <div className="gotas" aria-hidden>{[0, 1, 2, 3, 4, 5, 6].map((n) => <span key={n} style={{ "--n": n } as React.CSSProperties} />)}</div>
        <EscenaLogin />
        <div className="brand">
          <span className="brand-mark"><img src="/logo-mark.svg" alt="" width={26} height={26} /></span>
          <b>Combusti<em>Control</em></b>
        </div>
        <div className="auth-pitch">
          <h1><Aparece texto="Del pedido a la factura, vale por vale." subrayar={3} /></h1>
          <p className="auth-rota" aria-hidden>Hoy toca: <Escribiendo palabras={["emitir", "autorizar", "atender", "facturar"]} inicio={2600} /></p>
          <ol>
            {PASOS.map(({ Icono, t, d }) => (
              <li key={t}><Icono size={18} aria-hidden /><span><b>{t}</b> {d}</span></li>
            ))}
          </ol>
          <p className="auth-also"><Ban size={15} aria-hidden /> Y si algo se emitió por error, se anula con su motivo.</p>
        </div>
      </section>
      <section className="auth-panel">
        <div className="auth-card">
          <img className="auth-logo" src="/logo.svg" alt="CombustiControl" width={52} height={52} />
          <h2>Ingresar</h2>
          <p className="muted">{correo ? "Usa la cuenta que te dieron para el sistema." : "Acceso de demostración."}</p>
          <LoginForm error={consulta.error ?? (consulta.vencida ? "vencida" : undefined)} siguiente={siguiente} correo={correo} />
          {demoLocal && <p className="auth-demo">Modo local: usuario <code>profesor</code>, contraseña <code>vales2026</code>.</p>}
        </div>
      </section>
    </main>
  );
}

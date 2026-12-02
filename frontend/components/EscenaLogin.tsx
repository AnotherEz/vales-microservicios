import fs from "node:fs";
import path from "node:path";
import type { CSSProperties } from "react";

/** Fotos reales del panel: public/login/foto-1.jpg, foto-2.jpg, foto-3.jpg (hasta tres). */
function fotos(): string[] {
  try {
    return fs
      .readdirSync(path.join(process.cwd(), "public", "login"))
      .filter((f) => /^foto-.*\.(jpe?g|webp|avif)$/i.test(f))
      .sort()
      .slice(0, 3);
  } catch {
    return [];
  }
}

const ESCENA = path.join(process.cwd(), "public", "login", "escena");

/** Escena animada con capas recortadas: public/login/escena/{fondo.jpg, boquilla.webp, <vehículos>.webp}. */
function hayEscena(): boolean {
  return ["fondo.jpg", "boquilla.webp", "auto.webp"].every((f) => fs.existsSync(path.join(ESCENA, f)));
}

/**
 * Los vehículos de la flota que van pasando por el surtidor, en el orden en que llegan.
 * w = ancho de la foto en el panel; hx/hy = dónde está la boca de llenado dentro de la foto (0–1);
 * ar = alto/ancho de la foto. La boca queda siempre en el punto donde la boquilla hace contacto.
 */
const FLOTA = [
  { id: "auto", w: 118, hx: 0.62, hy: 0.587, ar: 0.958, gal: 12, vale: "2026120001", quien: "Sedán · Grifosa S.A.C." },
  { id: "volquete", w: 72, hx: 0.532, hy: 0.57, ar: 1.437, gal: 60, vale: "2026120004", quien: "Volquete · Grifo Vigma S.R.L." },
  { id: "camioneta", w: 78, hx: 0.572, hy: 0.499, ar: 1.127, gal: 18, vale: "2026120007", quien: "Camioneta · Grifosa S.A.C." },
  { id: "cisterna", w: 66, hx: 0.535, hy: 0.413, ar: 1.043, gal: 85, vale: "2026110006", quien: "Cisterna · Grifo Vigma S.R.L." },
  { id: "cargador", w: 77, hx: 0.552, hy: 0.559, ar: 1.352, gal: 45, vale: "2026120011", quien: "Cargador frontal · Estación Los Andes" },
  { id: "hatchback", w: 81, hx: 0.587, hy: 0.572, ar: 1.257, gal: 9, vale: "2026120013", quien: "Auto · Grifosa S.A.C." },
  { id: "excavadora", w: 75, hx: 0.536, hy: 0.644, ar: 1.185, gal: 40, vale: "2026120016", quien: "Excavadora · Grifo Vigma S.R.L." },
] as const;

const RANURAS = FLOTA.length;

function flotaDisponible() {
  const hay = FLOTA.filter((v) => fs.existsSync(path.join(ESCENA, `${v.id}.webp`)));
  // si faltan fotos se repiten las que hay para que el ciclo nunca quede vacío
  return Array.from({ length: RANURAS }, (_, k) => hay[k % hay.length]);
}

/**
 * Fondo del panel de ingreso: una foto real (o hasta tres que se mezclan despacio) bajo una capa guinda
 * que deja leer el texto. Con las capas en public/login/escena se anima una flota que llega al surtidor,
 * recibe la boquilla, carga y se va; el ciclo da vueltas sin parar.
 * Sin fotos en public/login queda la escena dibujada de respaldo.
 */
export function EscenaLogin() {
  if (hayEscena()) {
    const flota = flotaDisponible();
    return (
      <div className="escena-viva" aria-hidden>
        <div className="capa fondo" />
        <div className="sol-destello" />
        {flota.map((v, k) => (
          <div
            key={k}
            className="capa vehiculo"
            style={{ "--k": k, "--w": `${v.w}cqw`, "--hx": v.hx, "--hy": v.hy, "--ar": v.ar, "--mascara": `url(/login/escena/${v.id}.webp)` } as CSSProperties}
          >
            <img src={`/login/escena/${v.id}.webp`} alt="" decoding="async" />
            <i className="brillo" />
          </div>
        ))}
        <img className="capa boquilla" src="/login/escena/boquilla.webp" alt="" />
        <div className="destello-contacto" />
        {flota.map((v, k) => (
          <div key={k} className="lectura" style={{ "--k": k, "--gal": v.gal } as CSSProperties}>
            <small>Vale {v.vale}</small>
            <b className="gal" />
            <em>{v.quien}</em>
            <i className="barra" />
          </div>
        ))}
        <div className="velo" />
      </div>
    );
  }
  const lista = fotos();
  if (!lista.length) {
    return <img className="auth-escena" src="/login-escena.svg" alt="" aria-hidden width={720} height={260} />;
  }
  return (
    <div className="auth-fotos" data-n={lista.length} aria-hidden>
      {lista.map((n, k) => (
        <div key={n} className="foto" style={{ backgroundImage: `url(/login/${n})`, "--k": k } as CSSProperties} />
      ))}
    </div>
  );
}

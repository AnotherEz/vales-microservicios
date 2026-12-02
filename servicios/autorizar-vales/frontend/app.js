import * as ui from "./components/controles.js";
import { confirmarCierreSesion } from "./components/dialogos.js";
import { montarMarcoAplicacion } from "./components/marco-aplicacion.js";
import navegacion from "./components/navegacion.js";
import { permisos } from "./state/permisos.js";
import formato from "./shared/formato.js";
import { rutas, tituloRuta } from "./router/rutas.js";
import { actualizarSesion } from "./service/sesion.js";
import { cerrarSesion } from "./api/sesion-api.js";
import { habilitarDetalleVales } from "./features/vales/detalle.js";
import mostrarAcceso from "./features/acceso/pagina.js";

const primeraRuta = () => permisos.current?.allow[0];
const puedeAbrir = ruta => Object.hasOwn(rutas, ruta) && permisos.can(ruta);

function mostrarRuta(fragmento) {
  const solicitada = fragmento;
  const ruta = puedeAbrir(solicitada) ? solicitada : primeraRuta();
  if (!ruta) return;
  if (ruta !== solicitada) history.replaceState(null, "", "#" + ruta);
  navegacion.active(ruta);
  rutas[ruta]();
  document.title = tituloRuta(ruta) + " | Vales";
}

function navegar(ruta) {
  if (!puedeAbrir(ruta)) {
    ui.toast("Tu perfil no tiene acceso a este servicio.");
    return;
  }
  navegacion.close();
  if (location.hash === "#" + ruta) mostrarRuta(ruta);
  else location.hash = ruta;
}

async function cambiarRuta() {
  if (!permisos.current) return;
  const destino = location.hash;
  try {
    await actualizarSesion();
    if (destino === location.hash) mostrarRuta(destino.slice(1));
  } catch (error) {
    ui.toast(error.message);
  }
}

async function iniciar() {
  if (location.pathname === "/app/login") {
    mostrarAcceso();
    return;
  }
  const app = document.getElementById("app");
  app.innerHTML = '<p role="status" class="content">Cargando vales…</p>';
  try {
    await actualizarSesion();
    montarMarcoAplicacion(app, permisos.current, {
      alCerrarSesion: () => confirmarCierreSesion(cerrarSesion).catch(error => ui.toast(error.message)),
    });
    if (primeraRuta()) mostrarRuta(location.hash.slice(1));
    else document.getElementById("view").textContent = "La autorización está disponible para la jefatura de cada zonal.";
  } catch (error) {
    app.innerHTML = `<p role="alert" class="content">${formato.escape(error.message)}</p>`;
  }
}

document.addEventListener("click", evento => {
  const control = evento.target.closest("[data-route]");
  if (control) navegar(control.dataset.route);
});
window.addEventListener("hashchange", cambiarRuta);
habilitarDetalleVales();
iniciar();

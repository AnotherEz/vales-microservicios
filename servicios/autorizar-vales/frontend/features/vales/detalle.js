import F from "../../shared/formato.js";
import { button } from "../../components/controles.js";
import { sheet } from "../../components/dialogos.js";
import { vales } from "../../state/vales.js";
import presentador from "./presentador.js";

export function abrirDetalleVale(vale) {
  if (!vale) return;
  sheet({
    title: "Vale " + F.reference(vale),
    subtitle: "Detalle del vale",
    content: presentador.details(vale),
    footer: button("Cerrar", { attrs: "data-close" }),
  });
}

export function habilitarDetalleVales() {
  document.addEventListener("click", evento => {
    const control = evento.target.closest("[data-vale-detail]");
    if (control) abrirDetalleVale(vales.get(control.dataset.valeDetail));
  });
}

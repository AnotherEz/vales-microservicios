import * as ui from "../../components/controles.js";
import formato from "../../shared/formato.js";
import { catalogos } from "../../state/catalogos.js";

// Shared voucher identity, sectioned detail and operation receipts.
export default (() => {
  const e = formato.escape;
  const facts = (items, className = "") =>
    `<dl class="vale-facts ${className}">${items.map(([label, value, icon]) => `<div><dt>${icon ? ui.icon(icon) : ""}${e(label)}</dt><dd>${e(value ?? "—")}</dd></div>`).join("")}</dl>`;
  const identity = (v) => {
    const tag = "div";
    return `<${tag} class="voucher-stub"><span class="record-icon voucher-mark">${ui.icon("ticket")}</span><${tag} class="voucher-identity"><span class="voucher-label">Vale de combustible</span><strong class="voucher-code">${e(formato.code(v))}</strong><span class="voucher-label">${e(v.zone)}</span></${tag}>${ui.badge(v.state)}</${tag}>`;
  };
  const section = (title, icon, content) =>
    `<section class="vale-detail-section"><h3>${ui.icon(icon)}${e(title)}</h3>${content}</section>`;
  const supplyName = (v) => catalogos.supply?.(v.supply)?.name || v.supplyName;
  const providerName = (v) => catalogos.provider?.(v.provider)?.name || v.providerName;
  const details = (v) => `<div class="vale-details">
    ${identity(v)}
    ${section(
      "Emisión",
      "file-text",
      facts([
        ["Fecha de emisión", formato.date(v.emission)],
        ["Proveedor", catalogos.provider(v.provider)?.name],
        ["RUC", catalogos.provider(v.provider)?.ruc],
        ["Contrato", v.contract],
        ...(v.third ? [["Tercero", v.third], ["Destino o motivo", v.destination]] : []),
      ]),
    )}
    ${section(
      "Combustible",
      "droplet",
      facts([
        ["Suministro", catalogos.supply(v.supply)?.name],
        ["Cantidad emitida", formato.qty(v.quantity) + " gal"],
        ["Precio referencial por galón", formato.money(v.price)],
        ["Importe estimado", formato.money(formato.amount(v.quantity, v.price))],
      ]),
    )}
    ${section(
      "Asignación",
      "user-round",
      facts([
        ["Trabajador", catalogos.worker(v.worker)?.name || v.workerName],
        ["DNI", v.workerDocument || "Se verifica con el documento del conductor"],
        ["Unidad organizativa", v.org],
        ["Centro de costo", v.center],
        ...(v.centerLocality ? [["Localidad del centro", v.centerLocality]] : []),
        ...(v.centerLocationReference ? [["Ubicación de referencia", v.centerLocationReference]] : []),
        ["Zonal", v.zone],
        ["Localidad", v.locality],
        ["Unidad móvil", catalogos.unit(v.unit)?.plate || v.plate || "Sin unidad móvil"],
        ...(v.unitBase ? [["Zonal base de la unidad", v.unitBase]] : []),
      ]),
    )}
    ${section(
      "Responsables",
      "history",
      `<ul class="vale-history">${[
        ["Registrado por", v.registeredBy, v.registeredAt || v.emission],
        ...(v.authorizedBy
          ? [["Autorizado por", v.authorizedBy, v.authorized]]
          : []),
      ]
        .map(
          ([label, person, date]) =>
            `<li><span>${e(label)}</span><strong>${e(person?.name || "Sin registro")}</strong><time>${e(formato.date(date))}</time></li>`,
        )
        .join("")}</ul>`,
    )}
    ${section("Observación", "message-square", `<p class="vale-note">${e(v.note || "Sin observación")}</p>`)}
  </div>`;
  const baseFacts = (v) =>
    facts([
      ["Suministro", supplyName(v), "droplet"],
      ["Cantidad emitida", formato.qty(v.quantity) + " gal", "gauge"],
      ["Proveedor", providerName(v), "fuel"],
      [v.hasThird ? "Trabajador responsable" : "Trabajador", catalogos.worker?.(v.worker)?.name || v.workerName, "user-round"],
    ]);
  const card = (v, { clickable = false, content = baseFacts(v) } = {}) => {
    return `<article class="voucher-receipt voucher-card ${clickable ? "voucher-card--clickable" : ""}">${identity(v)}<div class="receipt-content">${content}</div>${clickable ? `<button type="button" class="voucher-card-hit" data-vale-detail="${e(v.id)}" aria-label="Ver detalle del vale ${e(formato.reference(v))}"><span class="sr-only">Ver detalle del vale ${e(formato.reference(v))}</span></button>` : ""}</article>`;
  };
  const selection = (vales) =>
    `<ul class="approval-vales">${vales.map((v) => `<li>${card(v, { clickable: true })}</li>`).join("")}</ul>`;
  return { details, selection };
})();

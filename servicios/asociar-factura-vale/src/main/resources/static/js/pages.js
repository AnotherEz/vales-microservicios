import { confirmarAccion, notificar } from "./modal.js";
import {

    API, $, pagina, api, moneda, numero,

    fecha, estados, estadoHTML, escapeHTML,

    descripcion, contenido, panel, campo,

    formulario, activarFormulario, tabla

} from "./app.js";
const json = datos => JSON.stringify(datos);
const estadistica = (titulo, valor, nota = "") => `

    <div class="stat">

        <div class="stat-title">${escapeHTML(titulo)}</div>

        <div class="stat-number">${escapeHTML(valor)}</div>

        <div class="stat-note">${escapeHTML(nota)}</div>

    </div>

`;
const aviso = texto => `

    <div class="notice">${texto}</div>

`;
const avisoError = texto => `

    <div class="notice warning">

        ${escapeHTML(texto)}

    </div>

`;
const filaVale = vale => `

    <tr>

        <td><strong>${escapeHTML(vale.codigoVale)}</strong></td>

        <td>${estadoHTML(vale.estadoVale)}</td>

        <td>${escapeHTML(vale.codProveedor)}</td>

        <td>${numero(vale.cantidadEmitida)}</td>

        <td>${moneda(vale.importe)}</td>

    </tr>

`;
async function consultarVales() {

    return await api("");

}
function mostrarErrorPrincipal(error) {

    contenido(panel(

        "Error al cargar la información",

        avisoError(error.message)

    ));

}
// --------------------------------------------------

// PANEL PRINCIPAL

// --------------------------------------------------
async function dashboard() {

    descripcion(

        "Resumen general de vales, operaciones y consumo."

    );
    contenido(`

        <div id="indicadores" class="stats"></div>
        <div class="grid-2">

            ${panel(

                "Accesos rápidos",

                `<div class="quick-grid">

                    ${[

                        ["/pages/facturas.html", "▤", "Asociar factura"]

                    ].map(([url, icono, titulo]) => `

                        <a class="quick-link" href="${url}">

                            <span class="quick-icon">${icono}</span>

                            ${titulo}

                        </a>

                    `).join("")}

                </div>`

            )}
            ${panel(

                "Información del sistema",

                aviso(`

                    <strong>Flujo operativo</strong>

                    <p>1. Registrar un vale de combustible.</p>

                    <p>2. Autorizar su utilización.</p>

                    <p>3. Registrar la atención y el consumo real.</p>

                    <p>4. Asociar el vale a una factura.</p>

                    <p>La anulación es un proceso alternativo.</p>

                `)

            )}

        </div>
        ${panel(

            "Vales registrados",

            `<div id="tablaVales"></div>`,

            "Consulta en tiempo real desde PostgreSQL"

        )}

    `);
    try {

        const vales = await consultarVales();
        const emitidos = vales.filter(v =>

            v.estadoVale === 0

        ).length;
        const autorizados = vales.filter(v =>

            v.estadoVale === 1

        ).length;
        const usados = vales.filter(v =>

            v.estadoVale === 3

        ).length;
        const anulados = vales.filter(v =>

            v.estadoVale === 4

        ).length;
        $("#indicadores").innerHTML = [

            estadistica("Total de vales", vales.length),

            estadistica("Emitidos", emitidos, "Estado 0"),

            estadistica("Autorizados", autorizados, "Estado 1"),

            estadistica("Usados", usados, "Estado 3"),

            estadistica("Anulados", anulados, "Estado 4")

        ].join("");
        $("#tablaVales").innerHTML = tabla(

            ["Código", "Estado", "Proveedor", "Galones", "Importe"],

            vales.slice(-15).reverse().map(filaVale).join("")

        );

    } catch (error) {

        $("#indicadores").innerHTML =

            avisoError(error.message);

    }

}
// --------------------------------------------------

// SERVICIO 4 - ASOCIAR FACTURA

// --------------------------------------------------
function facturas() {
    descripcion(

        "Selecciona vales consumidos y asócialos a una factura."

    );
    let pendientes = [];

    let seleccionados = new Set();

    let proveedorSeleccionado = null;

    let cargando = false;
    contenido(`

        <div class="grid-2">
            ${panel(

                "Datos de la factura",

                `

                <form id="formFactura">
                    <div class="field">

                        <label for="codigoFactura">

                            Número de factura

                            <span class="required">*</span>

                        </label>
                        <input

                            type="number"

                            id="codigoFactura"

                            name="codigoFactura"

                            min="1"

                            max="2147483647"

                            step="1"

                            placeholder="Ejemplo: 1055"

                            required

                        >

                    </div>
                    <div class="factura-resumen">

                        <div>

                            <span>Vales seleccionados</span>

                            <strong id="cantidadSeleccionados">0</strong>

                        </div>
                        <div>

                            <span>Proveedor seleccionado</span>

                            <strong id="proveedorSeleccionado">

                                Ninguno

                            </strong>

                        </div>
                        <div class="factura-total">

                            <span>Importe total</span>

                            <strong id="totalSeleccionado">

                                S/ 0.00

                            </strong>

                        </div>

                    </div>
                    <div class="actions">

                        <button

                            type="submit"

                            class="btn btn-primary"

                            id="btnAsociar"

                            disabled

                        >

                            Asociar factura

                        </button>
                        <button

                            type="button"

                            class="btn btn-secondary"

                            id="btnLimpiarSeleccion"

                        >

                            Limpiar selección

                        </button>

                    </div>
                    <div id="resultado"

                         class="result"

                         role="status">

                    </div>
                </form>

                `,

                "Servicio 04 — Asociación de vales consumidos"

            )}
            ${panel(

                "Reglas de facturación",

                `

                <div class="notice">

                    <strong>Condiciones de asociación</strong>
                    <p>

                        Solo se mostrarán vales en estado

                        <strong>3 — USADO</strong>

                        y sin factura asociada.

                    </p>
                    <p>

                        Selecciona uno o varios vales

                        de un mismo proveedor.

                    </p>
                    <p>

                        El sistema calculará el

                        importe total automáticamente.

                    </p>
                    <p>

                        Los vales facturados dejarán

                        de aparecer entre los pendientes.

                    </p>

                </div>

                `

            )}

        </div>
        ${panel(

            "Vales pendientes de facturar",

            `

            <div class="factura-toolbar">

                <div>

                    <strong id="cantidadPendientes">

                        Cargando vales...

                    </strong>

                    <p>

                        Selecciona los vales que

                        deseas asociar a la factura.

                    </p>

                </div>
                <button

                    type="button"

                    id="btnActualizarPendientes"

                    class="btn btn-secondary"

                >

                    Actualizar

                </button>

            </div>
            <div class="table-wrap">

                <table class="tabla-facturas">

                    <thead>

                        <tr>

                            <th>Seleccionar</th>

                            <th>Código de vale</th>

                            <th>Proveedor (RUC)</th>

                            <th>Galones</th>

                            <th>Precio real</th>

                            <th>Importe</th>

                        </tr>

                    </thead>
                    <tbody id="cuerpoPendientes">

                        <tr>

                            <td colspan="6" class="empty">

                                Cargando información...

                            </td>

                        </tr>

                    </tbody>

                </table>

            </div>
            <div id="mensajePendientes"></div>

            `,

            "Vales consumidos disponibles para facturación"

        )}
        ${panel(

            "Consultar facturas asociadas",

            `

            <form id="formBuscarFactura"

                  class="factura-buscador">
                <div class="field">

                    <label for="buscarCodigoFactura">

                        Número de factura

                    </label>
                    <input

                        type="number"

                        id="buscarCodigoFactura"

                        min="1"

                        max="2147483647"

                        step="1"

                        placeholder="Ejemplo: 1054"

                        required

                    >

                </div>
                <button

                    type="submit"

                    class="btn btn-primary"

                >

                    Buscar factura

                </button>

            </form>
            <div id="resultadoBusquedaFactura">

                <div class="empty">

                    Ingresa un número para consultar

                    sus vales asociados.

                </div>

            </div>

            `,

            "Consulta los vales vinculados a una factura existente"

        )}

    `);
    const $id = id => document.getElementById(id);
    const codigoFactura = $id("codigoFactura");

    const btnAsociar = $id("btnAsociar");
    // ---------------------------------------------

    // UTILIDADES

    // ---------------------------------------------
    function obtenerProveedor(vale) {

        return String(vale.codProveedor ?? "").trim();

    }
    function obtenerCodigo(vale) {

        return String(vale.codigoVale ?? "").trim();

    }
    function cantidad(vale) {

        return Number(vale.cantidadConsumida ?? 0);

    }
    function importe(vale) {

        return Number(vale.importe ?? 0);

    }
    function normalizarSeleccion() {

        const disponibles = new Set(

            pendientes.map(obtenerCodigo)

        );
        seleccionados = new Set(

            [...seleccionados].filter(codigo =>

                disponibles.has(codigo)

            )

        );
        const primero = pendientes.find(vale =>

            seleccionados.has(obtenerCodigo(vale))

        );
        proveedorSeleccionado = primero

            ? obtenerProveedor(primero)

            : null;

    }
    function seleccionActual() {

        return pendientes.filter(vale =>

            seleccionados.has(obtenerCodigo(vale))

        );

    }
    function actualizarResumen() {

        const vales = seleccionActual();
        const total = vales.reduce(

            (suma, vale) => suma + importe(vale),

            0

        );
        $id("cantidadSeleccionados").textContent =

            vales.length;
        $id("proveedorSeleccionado").textContent =

            proveedorSeleccionado || "Ninguno";
        $id("totalSeleccionado").textContent =

            moneda(total);
        btnAsociar.disabled =

            cargando ||

            vales.length === 0 ||

            !codigoFactura.validity.valid;

    }
    function mensaje(texto, error = false) {

        const caja = $id("resultado");
        caja.className =

            `result visible ${error ? "error" : ""}`;
        caja.replaceChildren();
        const titulo = document.createElement("h3");

        titulo.textContent = error

            ? "No se pudo realizar la operación"

            : "Operación completada";
        const parrafo = document.createElement("p");

        parrafo.textContent = texto;
        caja.append(titulo, parrafo);

    }
    function mostrarAvisoTabla(texto) {

        $id("mensajePendientes").textContent = texto;

    }
    // ---------------------------------------------

    // DIBUJAR VALES PENDIENTES

    // ---------------------------------------------
    function dibujarPendientes() {
        normalizarSeleccion();
        $id("cantidadPendientes").textContent =

            `${pendientes.length} vale(s) pendientes`;
        const tbody = $id("cuerpoPendientes");

        tbody.replaceChildren();
        if (pendientes.length === 0) {

            const fila = tbody.insertRow();

            const celda = fila.insertCell();
            celda.colSpan = 6;

            celda.className = "empty";

            celda.textContent =

                "No hay vales pendientes de facturar.";
            actualizarResumen();

            return;

        }
        pendientes.forEach(vale => {
            const codigo = obtenerCodigo(vale);

            const proveedor = obtenerProveedor(vale);
            const fila = tbody.insertRow();
            const celdaCheck = fila.insertCell();
            const check = document.createElement("input");

            check.type = "checkbox";

            check.className = "factura-checkbox";

            check.value = codigo;

            check.checked = seleccionados.has(codigo);
            check.setAttribute(

                "aria-label",

                `Seleccionar vale ${codigo}`

            );
            // Evita seleccionar proveedores distintos

            if (proveedorSeleccionado &&

                proveedorSeleccionado !== proveedor &&

                !check.checked) {
                check.disabled = true;

                check.title =

                    "Este vale pertenece a otro proveedor";

            }
            celdaCheck.appendChild(check);
            const celdaCodigo = fila.insertCell();

            const textoCodigo =

                document.createElement("strong");
            textoCodigo.textContent = codigo;

            celdaCodigo.appendChild(textoCodigo);
            fila.insertCell().textContent = proveedor;
            fila.insertCell().textContent =

                numero(cantidad(vale));
            fila.insertCell().textContent =

                moneda(vale.precioReal);
            fila.insertCell().textContent =

                moneda(importe(vale));
            if (check.checked) {

                fila.classList.add("fila-seleccionada");

            }

        });
        actualizarResumen();

    }
    // ---------------------------------------------

    // CARGAR VALES DESDE SPRING BOOT

    // ---------------------------------------------
    async function cargarPendientes() {
        $id("btnActualizarPendientes").disabled = true;
        try {

            const datos = await api("/pendientes-factura");
            if (!Array.isArray(datos)) {

                throw new Error(

                    "El servidor no devolvió una lista válida."

                );

            }
            // Filtro adicional de seguridad visual.

            // El backend realiza las validaciones reales.

            pendientes = datos.filter(vale =>

                Number(vale.estadoVale) === 3 &&

                vale.codigoFactura == null

            );
            dibujarPendientes();

            mostrarAvisoTabla("");
        } catch (error) {

            pendientes = [];

            seleccionados.clear();

            proveedorSeleccionado = null;

            dibujarPendientes();

            mostrarAvisoTabla(

                "No se pudieron cargar los vales: "

                + error.message

            );
        } finally {

            $id("btnActualizarPendientes").disabled = false;

        }

    }
    // ---------------------------------------------

    // SELECCIONAR Y DESELECCIONAR VALES

    // ---------------------------------------------
    $id("cuerpoPendientes").addEventListener(

        "change",

        event => {
            if (!event.target.matches(

                    ".factura-checkbox")) {

                return;

            }
            const codigo = event.target.value;
            const vale = pendientes.find(v =>

                obtenerCodigo(v) === codigo

            );
            if (!vale) return;
            const proveedor = obtenerProveedor(vale);
            if (event.target.checked) {
                if (proveedorSeleccionado &&

                    proveedorSeleccionado !== proveedor) {
                    event.target.checked = false;
                    mensaje(

                        "Solo puedes asociar vales "

                        + "del mismo proveedor.",

                        true

                    );
                    return;

                }
                seleccionados.add(codigo);

                proveedorSeleccionado = proveedor;
            } else {
                seleccionados.delete(codigo);
                if (seleccionados.size === 0) {

                    proveedorSeleccionado = null;

                }

            }
            dibujarPendientes();

        }

    );
    // ---------------------------------------------

    // LIMPIAR SELECCIÓN

    // ---------------------------------------------
    $id("btnLimpiarSeleccion").addEventListener(

        "click",

        () => {
            seleccionados.clear();

            proveedorSeleccionado = null;
            $id("resultado").className = "result";
            dibujarPendientes();

        }

    );
    codigoFactura.addEventListener(

        "input",

        actualizarResumen

    );
    // ---------------------------------------------

    // ASOCIAR FACTURA

    // ---------------------------------------------
    $id("formFactura").addEventListener(

        "submit",

        async event => {
            event.preventDefault();
            const vales = seleccionActual();
            if (vales.length === 0) {

                mensaje(

                    "Selecciona al menos un vale.",

                    true

                );

                return;

            }
            const proveedores = new Set(

                vales.map(obtenerProveedor)

            );
            if (proveedores.size !== 1) {

                mensaje(

                    "Todos los vales deben pertenecer "

                    + "al mismo proveedor.",

                    true

                );

                return;

            }
            if (!codigoFactura.validity.valid) {

                mensaje(

                    "Ingresa un número de factura válido.",

                    true

                );

                return;

            }
            const numeroFactura =

                Number(codigoFactura.value);
            if (!Number.isSafeInteger(numeroFactura) ||

                numeroFactura < 1 ||

                numeroFactura > 2147483647) {
                mensaje(

                    "El número de factura debe ser "

                    + "un entero positivo válido.",

                    true

                );

                return;

            }
            const codigosVales =

                vales.map(obtenerCodigo);
            const total = vales.reduce(

                (suma, vale) => suma + importe(vale),

                0

            );
            const confirmar = await confirmarAccion({ titulo: "Asociar factura", mensaje: `¿Asociar ${codigosVales.length} vale(s) a la factura ${numeroFactura}?`, detalle: `Proveedor: ${proveedorSeleccionado} | Importe total: ${moneda(total)}`, confirmar: "Asociar factura", tipo: "info" });
            if (!confirmar) return;
            cargando = true;

            actualizarResumen();
            try {
                // Evitar asociar una factura ya utilizada

                // con vales de un proveedor distinto.

                const existentes = await api(

                    `/factura/${numeroFactura}`

                );
                if (existentes.length > 0) {
                    const otrosProveedores = existentes.some(

                        vale => obtenerProveedor(vale)

                            !== proveedorSeleccionado

                    );
                    if (otrosProveedores) {

                        throw new Error(

                            "La factura ya tiene vales "

                            + "de otro proveedor asociado."

                        );

                    }

                }
                // El backend hace las validaciones

                // definitivas de estado y proveedor.

                const respuesta = await api(

                    "/asociar-factura",

                    {

                        method: "PUT",

                        body: JSON.stringify({

                            codigoFactura: numeroFactura,

                            codigosVales

                        })

                    }

                );
                mensaje(

                    respuesta.mensaje ||

                    "Factura asociada correctamente."

                );
                notificar(respuesta.mensaje || "Factura asociada correctamente", "success");
                seleccionados.clear();

                proveedorSeleccionado = null;
                // Actualizar tabla de pendientes

                await cargarPendientes();
                // Mostrar el detalle asociado

                $id("buscarCodigoFactura").value =

                    numeroFactura;
                await buscarFactura(numeroFactura);
            } catch (error) {
                mensaje(error.message, true);
                // Recargar para evitar selecciones obsoletas

                await cargarPendientes();
            } finally {

                cargando = false;

                actualizarResumen();

            }

        }

    );
    // ---------------------------------------------

    // CONSULTAR FACTURA ASOCIADA

    // ---------------------------------------------
    async function buscarFactura(numeroFactura) {
        const contenedor =

            $id("resultadoBusquedaFactura");
        contenedor.innerHTML =

            '<div class="empty">Consultando factura...</div>';
        try {
            const vales = await api(

                `/factura/${numeroFactura}`

            );
            if (!Array.isArray(vales) ||

                vales.length === 0) {
                contenedor.innerHTML = `

                    <div class="empty">

                        No existen vales asociados

                        a la factura

                        ${escapeHTML(numeroFactura)}.

                    </div>

                `;

                return;

            }
            const total = vales.reduce(

                (suma, vale) => suma + importe(vale),

                0

            );
            const proveedores = [

                ...new Set(vales.map(obtenerProveedor))

            ];
            const filas = vales.map(vale => `

                <tr>

                    <td>

                        <strong>

                            ${escapeHTML(vale.codigoVale)}

                        </strong>

                    </td>

                    <td>${escapeHTML(vale.codProveedor)}</td>

                    <td>${numero(vale.cantidadConsumida)}</td>

                    <td>${moneda(vale.importe)}</td>

                    <td>

                        ${estadoHTML(vale.estadoVale)}

                    </td>

                </tr>

            `).join("");
            contenedor.innerHTML = `

                <div class="factura-detalle-resumen">

                    <div>

                        <small>Factura</small>

                        <strong>

                            N.º ${escapeHTML(numeroFactura)}

                        </strong>

                    </div>
                    <div>

                        <small>Proveedor(es)</small>

                        <strong>

                            ${escapeHTML(proveedores.join(", "))}

                        </strong>

                    </div>
                    <div>

                        <small>Vales asociados</small>

                        <strong>${vales.length}</strong>

                    </div>
                    <div>

                        <small>Importe total</small>

                        <strong>${moneda(total)}</strong>

                    </div>

                </div>
                ${tabla(

                    [

                        "Código",

                        "Proveedor",

                        "Galones",

                        "Importe",

                        "Estado"

                    ],

                    filas

                )}

            `;
        } catch (error) {
            contenedor.innerHTML = `

                <div class="notice warning">

                    ${escapeHTML(error.message)}

                </div>

            `;

        }

    }
    $id("formBuscarFactura").addEventListener(

        "submit",

        async event => {
            event.preventDefault();
            const numeroFactura =

                Number($id("buscarCodigoFactura").value);
            if (!Number.isSafeInteger(numeroFactura) ||

                numeroFactura < 1 ||

                numeroFactura > 2147483647) {

                return;

            }
            await buscarFactura(numeroFactura);

        }

    );
    // Carga inicial

    actualizarResumen();

    cargarPendientes();

}
// --------------------------------------------------

// TABLA REUTILIZABLE DE VALES

// --------------------------------------------------
async function cargarTablaVales(id, estadosPermitidos = null) {

    const elemento = document.getElementById(id);
    if (!elemento) return;
    try {

        let vales = await consultarVales();
        if (estadosPermitidos) {

            vales = vales.filter(v =>

                estadosPermitidos.includes(v.estadoVale)

            );

        }
        elemento.innerHTML = tabla(

            ["Código", "Estado", "Proveedor", "Galones", "Importe"],

            vales.map(filaVale).join("")

        );
    } catch (error) {

        elemento.innerHTML = avisoError(error.message);

    }

}
// --------------------------------------------------

// INICIALIZAR PÁGINA ACTUAL

// --------------------------------------------------
const pantallas = {

    dashboard,

    facturas

};
if (pantallas[pagina]) {

    Promise.resolve()

        .then(() => pantallas[pagina]())

        .catch(mostrarErrorPrincipal);

}

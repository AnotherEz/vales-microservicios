    'use strict';

    const ESTADOS = {
      0: { codigo: 0, nombre: 'EMITIDO', badgeClass: 'badge-0' },
      1: { codigo: 1, nombre: 'AUTORIZADO', badgeClass: 'badge-1' },
      2: { codigo: 2, nombre: 'CONSUMIDO', badgeClass: 'badge-2' },
      3: { codigo: 3, nombre: 'USADO', badgeClass: 'badge-3' },
      4: { codigo: 4, nombre: 'ANULADO', badgeClass: 'badge-4' }
    };

    const state = {
      page: 0,
      size: 20,
      totalPages: 0,
      totalElements: 0,
      sort: 'fechaEmision',
      dir: 'desc',
      filtros: {
        estado: '',
        zonal: '',
        localidad: '',
        proveedor: '',
        desde: '',
        hasta: '',
        q: ''
      },
      valesActuales: []
    };

    const formatoMonedaPE = new Intl.NumberFormat('es-PE', {
      style: 'currency',
      currency: 'PEN',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });

    const formatoNumeroPE = new Intl.NumberFormat('es-PE', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2
    });

    function formatearMonto(valor) {
      if (valor === null || valor === undefined || valor === '' || isNaN(Number(valor))) {
        return 'S/ 0.00';
      }
      return formatoMonedaPE.format(Number(valor));
    }

    function formatearCantidad(valor) {
      if (valor === null || valor === undefined || valor === '' || isNaN(Number(valor))) {
        return '0';
      }
      return formatoNumeroPE.format(Number(valor));
    }

    function formatearFecha(fechaStr, incluirHora = false) {
      if (!fechaStr) return '—';
      try {
        const fecha = new Date(fechaStr);
        if (isNaN(fecha.getTime())) return String(fechaStr);

        const opciones = {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit'
        };

        if (incluirHora) {
          opciones.hour = '2-digit';
          opciones.minute = '2-digit';
        }

        return fecha.toLocaleDateString('es-PE', opciones);
      } catch (e) {
        return String(fechaStr);
      }
    }

    function asignarTexto(elemento, texto, fallback = '—') {
      if (!elemento) return;
      if (texto !== null && texto !== undefined && String(texto).trim() !== '') {
        elemento.textContent = String(texto);
      } else {
        elemento.textContent = fallback;
      }
    }

    function mostrarError(mensaje) {
      const banner = document.getElementById('errorBanner');
      const msgElem = document.getElementById('errorBannerMsg');
      if (banner && msgElem) {
        msgElem.textContent = mensaje;
        banner.classList.add('show');
      }
    }

    function ocultarError() {
      const banner = document.getElementById('errorBanner');
      if (banner) {
        banner.classList.remove('show');
      }
    }

    async function verificarSaludApi() {
      const badge = document.getElementById('btnHealth');
      const textElem = document.getElementById('healthText');

      try {
        asignarTexto(textElem, 'API: Verificando...');
        badge.className = 'health-badge';

        const resp = await fetch('/actuator/health', {
          headers: { 'Accept': 'application/json' },
          cache: 'no-store'
        });

        if (resp.ok) {
          const data = await resp.json();
          if (data && data.status === 'UP') {
            badge.className = 'health-badge up';
            asignarTexto(textElem, 'API: En línea (UP)');
            badge.title = 'Servicio saludable. Clic para re-verificar.';
            return;
          }
        }
        badge.className = 'health-badge down';
        asignarTexto(textElem, 'API: Degradada');
        badge.title = 'Respuesta no UP. Clic para re-verificar.';
      } catch (err) {
        badge.className = 'health-badge down';
        asignarTexto(textElem, 'API: Sin conexión');
        badge.title = 'No se pudo conectar a /actuator/health. Clic para reintentar.';
      }
    }

    function parseItemCatalogo(item, keyIdFallback, keyNombreFallback) {
      if (typeof item === 'string') {
        return { id: item, nombre: item };
      }
      const id = item[keyIdFallback] || item.codigo || item.id || item.codZonal || item.codLocalidad || item.codProveedor || item.ruc || '';
      const nombre = item[keyNombreFallback] || item.nombre || item.descripcion || item.razonSocial || item.zonal || item.localidad || item.proveedor || id;
      return { id: String(id), nombre: String(nombre) };
    }

    async function cargarCatalogos() {
      try {
        const respZonales = await fetch('/api/catalogos/zonales');
        if (respZonales.ok) {
          const zonales = await respZonales.json();
          const selectZonal = document.getElementById('filtroZonal');
          selectZonal.innerHTML = '';
          const optDef = document.createElement('option');
          optDef.value = '';
          optDef.textContent = 'Todas las zonales';
          selectZonal.appendChild(optDef);

          if (Array.isArray(zonales)) {
            zonales.forEach(z => {
              const parsed = parseItemCatalogo(z, 'codZonal', 'zonal');
              if (parsed.id) {
                const opt = document.createElement('option');
                opt.value = parsed.id;
                opt.textContent = `${parsed.id} - ${parsed.nombre}`;
                selectZonal.appendChild(opt);
              }
            });
          }
        }
      } catch (e) {
        console.warn('No se pudo cargar /api/catalogos/zonales:', e);
      }

      try {
        const respProv = await fetch('/api/catalogos/proveedores');
        if (respProv.ok) {
          const proveedores = await respProv.json();
          const selectProv = document.getElementById('filtroProveedor');
          selectProv.innerHTML = '';
          const optDef = document.createElement('option');
          optDef.value = '';
          optDef.textContent = 'Todos los proveedores';
          selectProv.appendChild(optDef);

          if (Array.isArray(proveedores)) {
            proveedores.forEach(p => {
              const parsed = parseItemCatalogo(p, 'codProveedor', 'proveedor');
              if (parsed.id) {
                const opt = document.createElement('option');
                opt.value = parsed.id;
                opt.textContent = `${parsed.id} - ${parsed.nombre}`;
                selectProv.appendChild(opt);
              }
            });
          }
        }
      } catch (e) {
        console.warn('No se pudo cargar /api/catalogos/proveedores:', e);
      }
    }

    async function cargarLocalidadesPorZonal(codZonal) {
      const selectLoc = document.getElementById('filtroLocalidad');
      selectLoc.innerHTML = '';

      if (!codZonal) {
        selectLoc.disabled = true;
        const opt = document.createElement('option');
        opt.value = '';
        opt.textContent = 'Seleccione una zonal primero';
        selectLoc.appendChild(opt);
        state.filtros.localidad = '';
        return;
      }

      const optCargando = document.createElement('option');
      optCargando.value = '';
      optCargando.textContent = 'Cargando localidades...';
      selectLoc.appendChild(optCargando);
      selectLoc.disabled = true;

      try {
        const resp = await fetch(`/api/catalogos/localidades?zonal=${encodeURIComponent(codZonal)}`);
        selectLoc.innerHTML = '';

        const optTodas = document.createElement('option');
        optTodas.value = '';
        optTodas.textContent = 'Todas las localidades';
        selectLoc.appendChild(optTodas);

        if (resp.ok) {
          const localidades = await resp.json();
          if (Array.isArray(localidades) && localidades.length > 0) {
            localidades.forEach(loc => {
              const parsed = parseItemCatalogo(loc, 'codLocalidad', 'localidad');
              if (parsed.id) {
                const opt = document.createElement('option');
                opt.value = parsed.id;
                opt.textContent = `${parsed.id} - ${parsed.nombre}`;
                selectLoc.appendChild(opt);
              }
            });
            selectLoc.disabled = false;
            return;
          }
        }
        selectLoc.disabled = false;
      } catch (e) {
        console.warn('Error al cargar localidades de zonal ' + codZonal, e);
        selectLoc.innerHTML = '';
        const optErr = document.createElement('option');
        optErr.value = '';
        optErr.textContent = 'Error al cargar localidades';
        selectLoc.appendChild(optErr);
        selectLoc.disabled = false;
      }
    }

    async function cargarResumen() {
      const params = new URLSearchParams();
      if (state.filtros.desde) params.set('desde', state.filtros.desde);
      if (state.filtros.hasta) params.set('hasta', state.filtros.hasta);
      if (state.filtros.zonal) params.set('zonal', state.filtros.zonal);
      if (state.filtros.proveedor) params.set('proveedor', state.filtros.proveedor);

      const qs = params.toString() ? `?${params.toString()}` : '';

      try {
        const resp = await fetch(`/api/vales/resumen${qs}`);
        if (!resp.ok) {
          throw new Error(`HTTP ${resp.status}`);
        }
        const data = await resp.json();

        for (let estadoId = 0; estadoId <= 4; estadoId++) {
          asignarTexto(document.getElementById(`count-${estadoId}`), '0');
          asignarTexto(document.getElementById(`amount-${estadoId}`), 'S/ 0.00');
          asignarTexto(document.getElementById(`extra-${estadoId}`), '0 unidades');
        }

        if (Array.isArray(data)) {
          data.forEach(item => {
            const estadoId = item.estadoVale ?? item.estado;
            if (estadoId !== undefined && estadoId >= 0 && estadoId <= 4) {
              const countElem = document.getElementById(`count-${estadoId}`);
              const amountElem = document.getElementById(`amount-${estadoId}`);
              const extraElem = document.getElementById(`extra-${estadoId}`);

              if (countElem) asignarTexto(countElem, formatearCantidad(item.cantidad || 0));
              if (amountElem) asignarTexto(amountElem, formatearMonto(item.importeTotal || 0));

              if (extraElem) {
                if (estadoId === 2 || estadoId === 3) {
                  const cant = item.cantidadConsumida !== undefined ? item.cantidadConsumida : (item.cantidadEmitida || 0);
                  asignarTexto(extraElem, `${formatearCantidad(cant)} consumidas`);
                } else {
                  const cant = item.cantidadEmitida !== undefined ? item.cantidadEmitida : 0;
                  asignarTexto(extraElem, `${formatearCantidad(cant)} emitidas`);
                }
              }
            }
          });
        }
      } catch (err) {
        console.warn('No se pudo cargar /api/vales/resumen:', err);
      }
    }

    async function cargarVales(pagina = 0) {
      state.page = pagina;
      ocultarError();

      const tbody = document.getElementById('tablaBody');
      const loading = document.getElementById('loadingIndicator');
      const emptyState = document.getElementById('emptyIndicator');
      const tableInfo = document.getElementById('tableInfo');

      tbody.innerHTML = '';
      emptyState.style.display = 'none';
      loading.style.display = 'block';
      asignarTexto(tableInfo, 'Consultando registros...');

      const params = new URLSearchParams();
      params.set('page', state.page);
      params.set('size', state.size);
      if (state.sort) params.set('sort', state.sort);
      if (state.dir) params.set('dir', state.dir);

      if (state.filtros.estado !== '') params.set('estado', state.filtros.estado);
      if (state.filtros.zonal) params.set('zonal', state.filtros.zonal);
      if (state.filtros.localidad) params.set('localidad', state.filtros.localidad);
      if (state.filtros.proveedor) params.set('proveedor', state.filtros.proveedor);
      if (state.filtros.desde) params.set('desde', state.filtros.desde);
      if (state.filtros.hasta) params.set('hasta', state.filtros.hasta);
      if (state.filtros.q) params.set('q', state.filtros.q.trim());

      try {
        const resp = await fetch(`/api/vales?${params.toString()}`);
        loading.style.display = 'none';

        if (!resp.ok) {
          const errData = await resp.json().catch(() => ({}));
          throw new Error(errData.mensaje || `Error en el servidor (HTTP ${resp.status})`);
        }

        const data = await resp.json();

        const listaVales = Array.isArray(data.content) ? data.content : (Array.isArray(data) ? data : []);
        state.valesActuales = listaVales;
        state.totalElements = data.totalElements ?? listaVales.length;
        state.totalPages = data.totalPages ?? (state.totalElements > 0 ? Math.ceil(state.totalElements / state.size) : 1);
        state.page = data.page ?? data.number ?? state.page;

        actualizarIndicadoresOrden();

        if (listaVales.length === 0) {
          emptyState.style.display = 'block';
          asignarTexto(tableInfo, 'No se encontraron vales con los filtros aplicados.');
          actualizarPaginacion();
          return;
        }

        const inicioIdx = (state.page * state.size) + 1;
        const finIdx = Math.min((state.page + 1) * state.size, state.totalElements);
        asignarTexto(tableInfo, `Mostrando ${inicioIdx} a ${finIdx} de ${state.totalElements} vales`);

        listaVales.forEach(vale => {
          const tr = document.createElement('tr');
          tr.tabIndex = 0;
          tr.setAttribute('role', 'button');
          tr.setAttribute('aria-label', `Ver detalle del vale ${vale.codigoVale || ''}`);

          tr.addEventListener('click', () => abrirModalDetalle(vale.codigoVale, vale));
          tr.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              abrirModalDetalle(vale.codigoVale, vale);
            }
          });

          const tdCodigo = document.createElement('td');
          const spanCod = document.createElement('span');
          spanCod.className = 'val-code';
          asignarTexto(spanCod, vale.codigoVale);
          tdCodigo.appendChild(spanCod);
          tr.appendChild(tdCodigo);

          const tdFecha = document.createElement('td');
          asignarTexto(tdFecha, formatearFecha(vale.fechaEmision));
          tr.appendChild(tdFecha);

          const tdUbicacion = document.createElement('td');
          const zonalTxt = vale.zonal || vale.codZonal || '—';
          const locTxt = vale.localidad || vale.codLocalidad || '—';
          asignarTexto(tdUbicacion, `${zonalTxt} / ${locTxt}`);
          tr.appendChild(tdUbicacion);

          const tdProveedor = document.createElement('td');
          asignarTexto(tdProveedor, vale.proveedor || vale.codProveedor || '—');
          tr.appendChild(tdProveedor);

          const tdTrabajador = document.createElement('td');
          const dniTxt = vale.dniTrabajador ? `[${vale.dniTrabajador}] ` : '';
          const nomTxt = vale.trabajador || '—';
          asignarTexto(tdTrabajador, `${dniTxt}${nomTxt}`);
          tr.appendChild(tdTrabajador);

          const tdCant = document.createElement('td');
          tdCant.className = 'text-right';
          asignarTexto(tdCant, formatearCantidad(vale.cantidadEmitida));
          tr.appendChild(tdCant);

          const tdImporte = document.createElement('td');
          tdImporte.className = 'text-right';
          const spanImp = document.createElement('span');
          spanImp.style.fontWeight = '600';
          asignarTexto(spanImp, formatearMonto(vale.importe));
          tdImporte.appendChild(spanImp);
          tr.appendChild(tdImporte);

          const tdEstado = document.createElement('td');
          tdEstado.className = 'text-center';
          const badge = document.createElement('span');
          const infoEstado = ESTADOS[vale.estadoVale] || { nombre: vale.estadoDescripcion || 'DESCONOCIDO', badgeClass: 'badge-0' };
          badge.className = `status-badge ${infoEstado.badgeClass}`;
          asignarTexto(badge, vale.estadoDescripcion || infoEstado.nombre);
          tdEstado.appendChild(badge);
          tr.appendChild(tdEstado);

          const tdAccion = document.createElement('td');
          tdAccion.className = 'text-center';
          const btnVer = document.createElement('button');
          btnVer.type = 'button';
          btnVer.className = 'btn btn-secondary';
          btnVer.style.padding = '3px 8px';
          btnVer.style.fontSize = '11px';
          btnVer.textContent = 'Ver';
          btnVer.title = 'Ver detalle completo del vale';
          btnVer.addEventListener('click', (e) => {
            e.stopPropagation();
            abrirModalDetalle(vale.codigoVale, vale);
          });
          tdAccion.appendChild(btnVer);
          tr.appendChild(tdAccion);

          tbody.appendChild(tr);
        });

        actualizarPaginacion();
      } catch (err) {
        loading.style.display = 'none';
        console.error('Error al cargar vales:', err);
        mostrarError(`Error al consultar vales: ${err.message}`);
        asignarTexto(tableInfo, 'Ocurrió un error al cargar la información.');
      }
    }

    function alternarOrden(columna) {
      if (state.sort === columna) {
        state.dir = (state.dir === 'asc') ? 'desc' : 'asc';
      } else {
        state.sort = columna;
        state.dir = 'asc';
      }
      cargarVales(0);
    }

    function actualizarIndicadoresOrden() {
      const thFecha = document.getElementById('thFechaEmision');
      const iconFecha = document.getElementById('iconSortFecha');
      const thImporte = document.getElementById('thImporte');
      const iconImporte = document.getElementById('iconSortImporte');

      if (state.sort === 'fechaEmision') {
        thFecha.classList.add('sorted');
        iconFecha.textContent = state.dir === 'asc' ? '▲' : '▼';
      } else {
        thFecha.classList.remove('sorted');
        iconFecha.textContent = '↕';
      }

      if (state.sort === 'importe') {
        thImporte.classList.add('sorted');
        iconImporte.textContent = state.dir === 'asc' ? '▲' : '▼';
      } else {
        thImporte.classList.remove('sorted');
        iconImporte.textContent = '↕';
      }
    }

    function actualizarPaginacion() {
      const btnFirst = document.getElementById('btnPageFirst');
      const btnPrev = document.getElementById('btnPagePrev');
      const btnNext = document.getElementById('btnPageNext');
      const btnLast = document.getElementById('btnPageLast');
      const statusText = document.getElementById('paginationStatus');
      const indicatorText = document.getElementById('pageIndicatorText');

      const paginaActual = state.page + 1;
      const totalPags = Math.max(state.totalPages, 1);

      asignarTexto(statusText, `Página ${paginaActual} de ${totalPags} (Total: ${state.totalElements} vales)`);
      asignarTexto(indicatorText, `${paginaActual} / ${totalPags}`);

      btnFirst.disabled = (state.page <= 0);
      btnPrev.disabled = (state.page <= 0);
      btnNext.disabled = (state.page >= state.totalPages - 1);
      btnLast.disabled = (state.page >= state.totalPages - 1);
    }

    async function abrirModalDetalle(codigoVale, datosPrecargados = null) {
      if (!codigoVale) return;

      const modal = document.getElementById('modalDetalle');
      const modalTitulo = document.getElementById('modalTitulo');
      const modalBadge = document.getElementById('modalBadgeEstado');
      const modalLoading = document.getElementById('modalLoading');
      const modalContent = document.getElementById('modalContent');

      modal.showModal();

      asignarTexto(modalTitulo, `Vale ${codigoVale}`);

      if (datosPrecargados) {
        poblarCamposModal(datosPrecargados);
      }

      modalLoading.style.display = 'block';
      try {
        const resp = await fetch(`/api/vales/${encodeURIComponent(codigoVale)}`);
        modalLoading.style.display = 'none';

        if (resp.ok) {
          const valeCompleto = await resp.json();
          poblarCamposModal(valeCompleto);
        } else if (!datosPrecargados) {
          throw new Error(`HTTP ${resp.status}`);
        }
      } catch (err) {
        modalLoading.style.display = 'none';
        console.warn(`No se pudo obtener detalle completo de ${codigoVale}, usando precargado:`, err);
      }
    }

    function poblarCamposModal(v) {
      const modalTitulo = document.getElementById('modalTitulo');
      const modalBadge = document.getElementById('modalBadgeEstado');

      asignarTexto(modalTitulo, `Vale ${v.codigoVale || ''}`);

      const infoEstado = ESTADOS[v.estadoVale] || { nombre: v.estadoDescripcion || 'DESCONOCIDO', badgeClass: 'badge-0' };
      modalBadge.className = `status-badge ${infoEstado.badgeClass}`;
      asignarTexto(modalBadge, v.estadoDescripcion || infoEstado.nombre);

      asignarTexto(document.getElementById('detCodigoVale'), v.codigoVale);
      asignarTexto(document.getElementById('detFechaEmision'), formatearFecha(v.fechaEmision, true));
      asignarTexto(document.getElementById('detTicket'), v.ticket);
      asignarTexto(document.getElementById('detIdSuministro'), v.idSuministro);
      asignarTexto(document.getElementById('detUsuario'), v.usuario);

      asignarTexto(document.getElementById('detDniTrabajador'), v.dniTrabajador);
      asignarTexto(document.getElementById('detTrabajador'), v.trabajador);
      const ccDesc = v.centroCosto ? `${v.codCentroCosto ? `[${v.codCentroCosto}] ` : ''}${v.centroCosto}` : v.codCentroCosto;
      asignarTexto(document.getElementById('detCentroCosto'), ccDesc);
      const uniDesc = v.unidad ? `${v.codigoUnidadMovil ? `[${v.codigoUnidadMovil}] ` : ''}${v.unidad}` : v.codigoUnidadMovil;
      asignarTexto(document.getElementById('detUnidad'), uniDesc);
      asignarTexto(document.getElementById('detPlaca'), v.placa);

      const provDesc = v.proveedor ? `${v.codProveedor ? `[${v.codProveedor}] ` : ''}${v.proveedor}` : v.codProveedor;
      asignarTexto(document.getElementById('detProveedor'), provDesc);
      asignarTexto(document.getElementById('detNroContrato'), v.nroContrato);
      const zonalDesc = v.zonal ? `${v.codZonal ? `[${v.codZonal}] ` : ''}${v.zonal}` : v.codZonal;
      asignarTexto(document.getElementById('detZonal'), zonalDesc);
      const locDesc = v.localidad ? `${v.codLocalidad ? `[${v.codLocalidad}] ` : ''}${v.localidad}` : v.codLocalidad;
      asignarTexto(document.getElementById('detLocalidad'), locDesc);

      asignarTexto(document.getElementById('detCantidadEmitida'), formatearCantidad(v.cantidadEmitida));
      asignarTexto(document.getElementById('detPrecioContrato'), formatearMonto(v.precioContrato));
      asignarTexto(document.getElementById('detCantidadConsumida'), formatearCantidad(v.cantidadConsumida));
      asignarTexto(document.getElementById('detPrecioReal'), formatearMonto(v.precioReal));
      asignarTexto(document.getElementById('detImporte'), formatearMonto(v.importe));

      asignarTexto(document.getElementById('detFechaAutorizacion'), formatearFecha(v.fechaAutorizacion, true));
      asignarTexto(document.getElementById('detFechaConsumo'), formatearFecha(v.fechaConsumo, true));
      asignarTexto(document.getElementById('detFechaAnulacion'), formatearFecha(v.fechaAnulacion, true));
      asignarTexto(document.getElementById('detCodigoFactura'), v.codigoFactura);
      asignarTexto(document.getElementById('detEstadoComprobante'), v.estadoComprobante !== undefined ? String(v.estadoComprobante) : '—');

      asignarTexto(document.getElementById('detObservacion'), v.observacion);

      const boxAnulacion = document.getElementById('boxObservacionAnulacion');
      if (v.observacionAnulacion || v.fechaAnulacion || v.estadoVale === 4) {
        boxAnulacion.style.display = 'block';
        asignarTexto(document.getElementById('detObservacionAnulacion'), v.observacionAnulacion || 'Sin motivo detallado');
      } else {
        boxAnulacion.style.display = 'none';
      }
    }

    function cerrarModalDetalle() {
      const modal = document.getElementById('modalDetalle');
      if (modal && modal.open) {
        modal.close();
      }
    }

    function exportarCsvActual() {
      if (!state.valesActuales || state.valesActuales.length === 0) {
        alert('No hay vales en la página actual para exportar.');
        return;
      }

      const columnas = [
        'Código Vale',
        'Fecha Emisión',
        'Cod Zonal',
        'Zonal',
        'Cod Localidad',
        'Localidad',
        'RUC / Cod Proveedor',
        'Proveedor',
        'Nro Contrato',
        'DNI Trabajador',
        'Trabajador',
        'Cantidad Emitida',
        'Cantidad Consumida',
        'Importe (S/)',
        'Estado ID',
        'Estado',
        'Ticket',
        'Placa'
      ];

      function escaparCsv(val) {
        if (val === null || val === undefined) return '""';
        const str = String(val).replace(/"/g, '""');
        return `"${str}"`;
      }

      const filas = [];
      filas.push(columnas.map(escaparCsv).join(','));

      state.valesActuales.forEach(v => {
        const fila = [
          v.codigoVale || '',
          v.fechaEmision || '',
          v.codZonal || '',
          v.zonal || '',
          v.codLocalidad || '',
          v.localidad || '',
          v.codProveedor || '',
          v.proveedor || '',
          v.nroContrato || '',
          v.dniTrabajador || '',
          v.trabajador || '',
          v.cantidadEmitida ?? '',
          v.cantidadConsumida ?? '',
          v.importe !== undefined ? Number(v.importe).toFixed(2) : '',
          v.estadoVale !== undefined ? v.estadoVale : '',
          v.estadoDescripcion || (ESTADOS[v.estadoVale] ? ESTADOS[v.estadoVale].nombre : ''),
          v.ticket || '',
          v.placa || ''
        ];
        filas.push(fila.map(escaparCsv).join(','));
      });

      const contenidoCsv = '\uFEFF' + filas.join('\r\n');
      const blob = new Blob([contenidoCsv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);

      const link = document.createElement('a');
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      link.href = url;
      link.setAttribute('download', `vales_pagina_${state.page + 1}_${timestamp}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }

    function exportarPdfActual() {
  if (!state.valesActuales || state.valesActuales.length === 0) {
    alert('No hay vales en la página actual para exportar.');
    return;
  }

  const columnas = ['Código', 'Fecha', 'Zonal', 'Localidad', 'Proveedor', 'Trabajador', 'Cant. emitida', 'Cant. consumida', 'Importe (S/)', 'Estado'];
  const filas = state.valesActuales.map(v => [
    v.codigoVale ?? '',
    v.fechaEmision ?? '',
    v.zonal ?? '',
    v.localidad ?? '',
    v.proveedor ?? '',
    v.trabajador ?? '',
    v.cantidadEmitida ?? '',
    v.cantidadConsumida ?? '',
    v.importe !== undefined && v.importe !== null ? Number(v.importe).toFixed(2) : '',
    v.estadoDescripcion || (ESTADOS[v.estadoVale] ? ESTADOS[v.estadoVale].nombre : '')
  ]);

  const doc = new window.jspdf.jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  doc.setFontSize(14);
  doc.text('Consulta de Vales', 14, 14);
  doc.setFontSize(9);
  doc.setTextColor(100);
  doc.text(`Página ${state.page + 1} · ${filas.length} registros · ${new Date().toLocaleString('es-PE')}`, 14, 20);

  doc.autoTable({
    head: [columnas],
    body: filas,
    startY: 24,
    styles: { fontSize: 8, cellPadding: 1.5 },
    headStyles: { fillColor: [71, 85, 105] }
  });

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  doc.save(`vales_pagina_${state.page + 1}_${timestamp}.pdf`);
}

document.addEventListener('DOMContentLoaded', () => {

      verificarSaludApi();
      document.getElementById('btnHealth').addEventListener('click', verificarSaludApi);

      cargarCatalogos();
      cargarResumen();

      cargarVales(0);

      const formFiltros = document.getElementById('formFiltros');

      const selectZonal = document.getElementById('filtroZonal');
      selectZonal.addEventListener('change', async (e) => {
        const codZonal = e.target.value;
        state.filtros.zonal = codZonal;
        await cargarLocalidadesPorZonal(codZonal);
        aplicarFiltros();
      });

      ['filtroEstado', 'filtroLocalidad', 'filtroProveedor', 'filtroDesde', 'filtroHasta'].forEach(id => {
        document.getElementById(id).addEventListener('change', aplicarFiltros);
      });

      let temporizadorQ = null;
      document.getElementById('filtroQ').addEventListener('input', () => {
        clearTimeout(temporizadorQ);
        temporizadorQ = setTimeout(aplicarFiltros, 400);
      });

      formFiltros.addEventListener('submit', (e) => {
        e.preventDefault();
        aplicarFiltros();
      });

      function aplicarFiltros() {
        clearTimeout(temporizadorQ);
        state.filtros.estado = document.getElementById('filtroEstado').value;
        state.filtros.zonal = document.getElementById('filtroZonal').value;
        state.filtros.localidad = document.getElementById('filtroLocalidad').value;
        state.filtros.proveedor = document.getElementById('filtroProveedor').value;
        state.filtros.desde = document.getElementById('filtroDesde').value;
        state.filtros.hasta = document.getElementById('filtroHasta').value;
        state.filtros.q = document.getElementById('filtroQ').value;

        document.querySelectorAll('.summary-card').forEach(c =>
          c.classList.toggle('active-filter', c.getAttribute('data-estado') === state.filtros.estado));

        cargarResumen();
        cargarVales(0);
      }

      document.getElementById('btnLimpiar').addEventListener('click', () => {
        formFiltros.reset();
        state.filtros = {
          estado: '',
          zonal: '',
          localidad: '',
          proveedor: '',
          desde: '',
          hasta: '',
          q: ''
        };

        const selectLoc = document.getElementById('filtroLocalidad');
        selectLoc.innerHTML = '<option value="">Seleccione una zonal primero</option>';
        selectLoc.disabled = true;

        document.querySelectorAll('.summary-card').forEach(c => c.classList.remove('active-filter'));

        cargarResumen();
        cargarVales(0);
      });

      const summaryCards = document.querySelectorAll('.summary-card');
      summaryCards.forEach(card => {
        card.addEventListener('click', () => {
          const estadoId = card.getAttribute('data-estado');
          const selectEstado = document.getElementById('filtroEstado');

          if (state.filtros.estado === estadoId) {
            state.filtros.estado = '';
            selectEstado.value = '';
            card.classList.remove('active-filter');
          } else {
            state.filtros.estado = estadoId;
            selectEstado.value = estadoId;
            summaryCards.forEach(c => c.classList.remove('active-filter'));
            card.classList.add('active-filter');
          }

          cargarVales(0);
        });

        card.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            card.click();
          }
        });
      });

      document.getElementById('btnExportarCsv').addEventListener('click', exportarCsvActual);
      document.getElementById('btnExportarPdf').addEventListener('click', exportarPdfActual);

      const selectPageSize = document.getElementById('selectPageSize');
      selectPageSize.addEventListener('change', (e) => {
        state.size = parseInt(e.target.value, 10) || 20;
        cargarVales(0);
      });

      document.getElementById('thFechaEmision').addEventListener('click', () => alternarOrden('fechaEmision'));
      document.getElementById('thImporte').addEventListener('click', () => alternarOrden('importe'));

      document.getElementById('btnPageFirst').addEventListener('click', () => {
        if (state.page > 0) cargarVales(0);
      });
      document.getElementById('btnPagePrev').addEventListener('click', () => {
        if (state.page > 0) cargarVales(state.page - 1);
      });
      document.getElementById('btnPageNext').addEventListener('click', () => {
        if (state.page < state.totalPages - 1) cargarVales(state.page + 1);
      });
      document.getElementById('btnPageLast').addEventListener('click', () => {
        if (state.page < state.totalPages - 1) cargarVales(state.totalPages - 1);
      });

      const modal = document.getElementById('modalDetalle');
      document.getElementById('btnCerrarModal').addEventListener('click', cerrarModalDetalle);
      document.getElementById('btnCerrarModalX').addEventListener('click', cerrarModalDetalle);

      modal.addEventListener('click', (e) => {
        const rect = modal.getBoundingClientRect();
        const isInDialog = (
          rect.top <= e.clientY && e.clientY <= rect.top + rect.height &&
          rect.left <= e.clientX && e.clientX <= rect.left + rect.width
        );
        if (!isInDialog) {
          modal.close();
        }
      });

      document.getElementById('btnCloseError').addEventListener('click', ocultarError);
    });

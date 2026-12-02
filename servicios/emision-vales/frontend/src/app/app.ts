import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Catalogos, EmisionService, SolicitudEmision, Vale, ValeEmitido } from './emision.service';
import { Observable, timeout } from 'rxjs';

function nuevaSolicitud(): SolicitudEmision {
  return { codigoZonal: '', codigoLocalidad: '', codigoProveedor: '', codigoTrabajador: '', contrato: '',
    suministro: '', cantidad: null, precio: null, centroCosto: '', unidad: null, observacion: '', usuario: '' };
}

@Component({ selector: 'app-root', imports: [FormsModule, DatePipe], templateUrl: './app.html' })
export class App implements OnInit {
  private readonly servicio = inject(EmisionService);
  private readonly cambios = inject(ChangeDetectorRef);
  catalogos?: Catalogos;
  solicitud = nuevaSolicitud();
  cargando = true;
  enviando = false;
  mensaje = '';
  error = '';
  vales: Vale[] = [];
  cargandoVales = true;
  errorVales = '';
  vista: 'lista' | 'formulario' = 'lista';
  codigoEdicion: string | null = null;

  ngOnInit() { this.cargarCatalogos(); this.cargarVales(); }

  cargarVales() {
    this.cargandoVales = true;
    this.errorVales = '';
    this.servicio.listar().pipe(timeout(12000)).subscribe({
      next: vales => { this.vales = vales; this.cargandoVales = false; this.cambios.markForCheck(); },
      error: () => { this.errorVales = 'No se pudo cargar la lista de vales.'; this.cargandoVales = false; this.cambios.markForCheck(); }
    });
  }

  nuevo() { this.codigoEdicion = null; this.solicitud = nuevaSolicitud(); this.error = ''; this.mensaje = ''; this.vista = 'formulario'; }
  editar(vale: Vale) {
    this.codigoEdicion = vale.codigo;
    this.solicitud = { codigoZonal: vale.codigoZonal, codigoLocalidad: vale.codigoLocalidad, codigoProveedor: vale.codigoProveedor,
      codigoTrabajador: vale.codigoTrabajador, contrato: vale.contrato ?? '', suministro: vale.suministro ?? '',
      cantidad: vale.cantidad, precio: vale.precio, centroCosto: vale.centroCosto ?? '', unidad: vale.unidad,
      observacion: vale.observacion ?? '', usuario: vale.usuario ?? '' };
    this.error = ''; this.mensaje = ''; this.vista = 'formulario';
  }
  volver() { this.vista = 'lista'; this.error = ''; }

  cargarCatalogos() {
    this.cargando = true;
    this.error = '';
    this.servicio.catalogos().pipe(timeout(12000)).subscribe({
      next: datos => { this.catalogos = datos; this.cargando = false; this.cambios.markForCheck(); },
      error: () => { this.error = 'No se pudieron cargar los datos. Comprueba la conexión e inténtalo de nuevo.'; this.cargando = false; this.cambios.markForCheck(); }
    });
  }

  emitir(formulario: NgForm) {
    if (formulario.invalid || this.enviando) return;
    this.enviando = true;
    this.error = '';
    this.mensaje = '';
    const codigo = this.codigoEdicion;
    const solicitud: Observable<void | ValeEmitido> = codigo ? this.servicio.actualizar(codigo, this.solicitud) : this.servicio.emitir(this.solicitud);
    solicitud.subscribe({
      next: vale => { this.mensaje = codigo ? `Vale ${codigo} actualizado correctamente.` : `Vale ${vale?.codigo} emitido correctamente.`; this.solicitud = nuevaSolicitud(); formulario.resetForm(this.solicitud); this.enviando = false; this.vista = 'lista'; this.cargarVales(); this.cambios.markForCheck(); },
      error: (error: HttpErrorResponse) => { this.error = error.error?.mensaje || 'No se pudo emitir el vale. Inténtalo de nuevo.'; this.enviando = false; this.cambios.markForCheck(); }
    });
  }
}

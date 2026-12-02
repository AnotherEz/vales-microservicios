import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { App } from './app';
import { Vale } from './emision.service';

const vale: Vale = {
  codigo: '0001-15-10-2026', fechaEmision: '2026-10-15T10:00:00', codigoZonal: '01',
  codigoLocalidad: '01', codigoProveedor: '123', codigoTrabajador: '12345678', contrato: null,
  suministro: null, cantidad: null, precio: null, centroCosto: null, unidad: null, observacion: null,
  usuario: null, estadoCodigo: 0, estadoDescripcion: 'EMITIDO', proveedor: 'Proveedor', trabajador: 'Trabajador'
};

async function preparar() {
  await TestBed.configureTestingModule({ imports: [App], providers: [provideHttpClient(), provideHttpClientTesting()] }).compileComponents();
  const fixture = TestBed.createComponent(App);
  fixture.detectChanges();
  const http = TestBed.inject(HttpTestingController);
  http.expectOne('/api/emision/catalogos').flush({ zonales: [{ codigo: '01', descripcion: 'Zonal' }],
    localidades: [{ codigo: '01', descripcion: 'Localidad', codigoZonal: '01' }],
    proveedores: [{ codigo: '123', descripcion: 'Proveedor' }], trabajadores: [{ codigo: '12345678', descripcion: 'Trabajador' }],
    contratos: [], centrosCosto: [], unidades: [] });
  http.expectOne('/api/vales').flush([vale]);
  await fixture.whenStable();
  return { fixture, http };
}

describe('Navegación de vales', () => {
  it('permite volver a la lista desde creación y edición', async () => {
    const { fixture, http } = await preparar();
    fixture.nativeElement.querySelector('.boton-primario').click();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('h1').textContent).toContain('Emitir vale');
    fixture.nativeElement.querySelector('.volver-lista').click();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('h1').textContent).toContain('Vales emitidos');
    fixture.nativeElement.querySelector('.boton-editar').click();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('h1').textContent).toContain('Editar vale');
    fixture.nativeElement.querySelector('.volver-lista').click();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('h1').textContent).toContain('Vales emitidos');
    http.verify();
  });

  it('regresa a la lista y la actualiza después de emitir', async () => {
    const { fixture, http } = await preparar();
    fixture.nativeElement.querySelector('.boton-primario').click();
    const app = fixture.componentInstance;
    Object.assign(app.solicitud, { codigoZonal: '01', codigoLocalidad: '01', codigoProveedor: '123', codigoTrabajador: '12345678' });
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    const peticion = http.expectOne('/api/vales');
    expect(peticion.request.method).toBe('POST');
    peticion.flush({ codigo: vale.codigo, fechaEmision: vale.fechaEmision });
    http.expectOne('/api/vales').flush([vale]);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('h1').textContent).toContain('Vales emitidos');
    expect(fixture.nativeElement.textContent).toContain('emitido correctamente');
    expect(fixture.nativeElement.querySelector('tbody').textContent).toContain(vale.codigo);
    http.verify();
  });

  it('regresa a la lista después de guardar una edición', async () => {
    const { fixture, http } = await preparar();
    fixture.nativeElement.querySelector('.boton-editar').click();
    await fixture.whenStable();
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    const peticion = http.expectOne(`/api/vales/${vale.codigo}`);
    expect(peticion.request.method).toBe('PUT');
    peticion.flush(null, { status: 204, statusText: 'No Content' });
    http.expectOne('/api/vales').flush([vale]);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('h1').textContent).toContain('Vales emitidos');
    expect(fixture.nativeElement.textContent).toContain('actualizado correctamente');
    http.verify();
  });
});

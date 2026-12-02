import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';

export interface Opcion { codigo: string; descripcion: string; }
export interface Catalogos {
  zonales: Opcion[];
  localidades: (Opcion & { codigoZonal: string })[];
  proveedores: Opcion[];
  trabajadores: Opcion[];
  contratos: (Opcion & { codigoProveedor: string })[];
  centrosCosto: Opcion[];
  unidades: Opcion[];
}
export interface SolicitudEmision {
  codigoZonal: string; codigoLocalidad: string; codigoProveedor: string; codigoTrabajador: string;
  contrato: string; suministro: string; cantidad: number | null; precio: number | null;
  centroCosto: string; unidad: number | null; observacion: string; usuario: string;
}
export interface ValeEmitido { codigo: string; fechaEmision: string; }
export interface Vale extends Omit<SolicitudEmision, 'contrato' | 'suministro' | 'centroCosto' | 'observacion' | 'usuario'> {
  codigo: string; fechaEmision: string; estadoCodigo: number | null; estadoDescripcion: string | null;
  proveedor: string | null; trabajador: string | null; contrato: string | null; suministro: string | null;
  centroCosto: string | null; observacion: string | null; usuario: string | null;
}

@Injectable({ providedIn: 'root' })
export class EmisionService {
  private readonly http = inject(HttpClient);
  catalogos() { return this.http.get<Catalogos>('/api/emision/catalogos'); }
  emitir(solicitud: SolicitudEmision) { return this.http.post<ValeEmitido>('/api/vales', solicitud); }
  listar() { return this.http.get<Vale[]>('/api/vales'); }
  actualizar(codigo: string, solicitud: SolicitudEmision) { return this.http.put<void>(`/api/vales/${encodeURIComponent(codigo)}`, solicitud); }
}

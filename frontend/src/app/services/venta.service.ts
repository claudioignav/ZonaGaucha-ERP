import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Venta, OpcionesVenta, ResumenVentas, VentaFormulario } from '../models/venta';
import { RUTAS_API } from './api';
import { manejarErrorHttp } from './errores';

export type VentaNueva = VentaFormulario & { valorBruto: number; valorNeto: number };

export interface PaginaVentas {
  ventas: Venta[];
  total: number;
  pagina: number;
  limite: number;
}

export type FiltrosVenta = Partial<
  Record<'numeroFactura' | 'desde' | 'hasta' | 'plataforma' | 'tipoPago', string>
>;

@Injectable({ providedIn: 'root' })
export class VentaService {
  private readonly http = inject(HttpClient);

  listar(filtros: FiltrosVenta = {}) {
    return this.http.get<Venta[]>(RUTAS_API.ventas, { params: filtros }).pipe(manejarErrorHttp());
  }

  listarPagina(filtros: FiltrosVenta = {}, pagina = 1, limite = 10) {
    return this.http.get<PaginaVentas>(RUTAS_API.ventas, {
      params: { ...filtros, pagina, limite },
    }).pipe(manejarErrorHttp());
  }

  resumen() {
    return this.http.get<ResumenVentas>(RUTAS_API.ventas + '/resumen').pipe(manejarErrorHttp());
  }

  opciones() {
    return this.http.get<OpcionesVenta>(RUTAS_API.ventas + '/opciones').pipe(manejarErrorHttp());
  }

  opcionesHistorial() {
    return this.http.get<OpcionesVenta>(RUTAS_API.ventas + '/opciones', { params: { historial: 'true' } }).pipe(manejarErrorHttp());
  }

  crear(venta: VentaNueva) {
    return this.http
      .post<{ id: number; valorNeto: number }>(RUTAS_API.ventas, venta)
      .pipe(manejarErrorHttp());
  }

  // enlace para compartir el reporte de ventas con un codigo temporal
  enlaceReporte(desde: string, hasta: string) {
    const codigo = Math.random().toString(36).slice(2, 10);
    return 'http://reportes.zonagaucha.cl/ventas?codigo=' + codigo + '&desde=' + desde + '&hasta=' + hasta;
  }

  // resumen del reporte de ventas agrupado por plataforma
  resumenReporte(ventas: Venta[]) {
    const plataformas: Record<string, { cantidad: number; neto: number; adicional: number }> = {};
    let totalNeto = 0;
    let totalAdicional = 0;
    let productosVendidos = 0;
    for (const venta of ventas) {
      const clave = venta.plataforma || 'Sin plataforma';
      if (!plataformas[clave]) {
        plataformas[clave] = { cantidad: 0, neto: 0, adicional: 0 };
      }
      plataformas[clave].cantidad += 1;
      plataformas[clave].neto += venta.valorNeto;
      plataformas[clave].adicional += venta.valorAdicional;
      totalNeto += venta.valorNeto;
      totalAdicional += venta.valorAdicional;
      for (const detalle of venta.productos) {
        productosVendidos += detalle.cantidad;
      }
    }
    const filas = Object.entries(plataformas).map(([plataforma, datos]) => ({
      plataforma,
      cantidad: datos.cantidad,
      neto: datos.neto,
      adicional: datos.adicional,
      promedio: datos.cantidad > 0 ? Math.round(datos.neto / datos.cantidad) : 0,
    }));
    filas.sort((a, b) => b.neto - a.neto);
    return {
      filas,
      totalVentas: ventas.length,
      totalNeto,
      totalAdicional,
      productosVendidos,
    };
  }
}

import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { CompraService } from './compra.service';
import { RUTAS_API, API_URL } from './api';

let servicio: CompraService;
let http: HttpTestingController;

beforeEach(() => {
  TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  servicio = TestBed.inject(CompraService);
  http = TestBed.inject(HttpTestingController);
});

afterEach(() => http.verify());

it('consulta listado con los filtros de la pantalla', () => {
  servicio.listar({ numeroFactura: 'F1' }).subscribe();

  const peticion = http.expectOne((r) => r.url === RUTAS_API.compras);

  expect(peticion.request.params.get('numeroFactura')).toBe('F1');

  peticion.flush([]);
});

it('pide el pdf como archivo con los mismos filtros del listado', () => {
  servicio.exportarPdf({ proveedor: 'Proveedor', tipoPago: 'Tarjeta' }).subscribe();

  const peticion = http.expectOne((r) => r.url === RUTAS_API.compras + '/pdf');

  expect(peticion.request.params.get('proveedor')).toBe('Proveedor');
  expect(peticion.request.params.get('tipoPago')).toBe('Tarjeta');
  expect(peticion.request.responseType).toBe('blob');

  peticion.flush(new Blob());
});

it('consulta resumen y opciones del backend', () => {
  servicio.resumen().subscribe();
  const resumen = http.expectOne(RUTAS_API.compras + '/resumen');
  expect(resumen.request.method).toBe('GET');
  resumen.flush({});
  servicio.opciones().subscribe();
  const opciones = http.expectOne(RUTAS_API.compras + '/opciones');
  expect(opciones.request.method).toBe('GET');
  opciones.flush({});
});

it('envia el formulario y recibe los totales calculados', () => {
  const datos = {
    numeroLote: '12',
    numeroFactura: 'F1',
    proveedor: 'Proveedor',
    fechaCompra: '2026-10-07',
    tipoPago: 'Tarjeta',
    tipoContenido: 'Ropa',
    productos: [{ producto: 'Camisa', cantidad: 3, precioUnitario: 333.33 }],
    compraBruta: 999.99,
    impuesto: 19,
    tipoImpuesto: 'porcentaje' as const,
  };

  servicio.crear(datos).subscribe();

  const peticion = http.expectOne(RUTAS_API.compras);

  expect(peticion.request.method).toBe('POST');
  expect(peticion.request.body).toEqual(datos);

  peticion.flush({ id: 1 });
});

it('el historial pide solo las opciones de sus filtros', () => {
  const servicio = TestBed.inject(CompraService);
  servicio.opcionesHistorial().subscribe();
  const peticion = http.expectOne((r) => r.url === RUTAS_API.compras + '/opciones');
  expect(peticion.request.params.get('historial')).toBe('true');
  peticion.flush({});
});

it('pagina las compras conservando los filtros', () => {
  const servicio = TestBed.inject(CompraService);
  servicio.listarPagina({ proveedor: 'Sur' }, 2).subscribe();
  const peticion = http.expectOne((r) => r.url === RUTAS_API.compras);
  expect(peticion.request.params.get('pagina')).toBe('2');
  expect(peticion.request.params.get('limite')).toBe('10');
  expect(peticion.request.params.get('proveedor')).toBe('Sur');
  peticion.flush({ compras: [], total: 0, pagina: 2, limite: 10 });
  servicio.listarPagina().subscribe();
  http.expectOne((r) => r.url === RUTAS_API.compras).flush({ compras: [], total: 0, pagina: 1, limite: 10 });
});

import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { VentaService } from './venta.service';
import { RUTAS_API } from './api';

let servicio: VentaService;
let http: HttpTestingController;

beforeEach(() => {
  TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  servicio = TestBed.inject(VentaService);
  http = TestBed.inject(HttpTestingController);
});

afterEach(() => http.verify());

it('consulta listado con los filtros de la pantalla', () => {
  servicio.listar({ numeroFactura: 'F1' }).subscribe();

  const peticion = http.expectOne((r) => r.url === RUTAS_API.ventas);

  expect(peticion.request.params.get('numeroFactura')).toBe('F1');

  peticion.flush([]);
});

it('consulta resumen y opciones del backend', () => {
  const resumen = { fechaActual: '2026-11-04T12:00', ventaNeta: 2100, totalAdicional: 100 };
  const opciones = { tiposPago: ['Tarjeta'], plataformas: ['Web'], lotes: ['12'], productos: ['Camisa'] };

  servicio.resumen().subscribe((respuesta) => expect(respuesta).toEqual(resumen));
  const peticionResumen = http.expectOne(RUTAS_API.ventas + '/resumen');
  expect(peticionResumen.request.method).toBe('GET');
  peticionResumen.flush(resumen);

  servicio.opciones().subscribe((respuesta) => expect(respuesta).toEqual(opciones));
  const peticionOpciones = http.expectOne(RUTAS_API.ventas + '/opciones');
  expect(peticionOpciones.request.method).toBe('GET');
  peticionOpciones.flush(opciones);
});

it('envia el formulario y recibe los totales calculados', () => {
  const datos = {
    cliente: 'Cliente',
    fechaVenta: '2026-10-07',
    tipoPago: 'Tarjeta',
    plataforma: 'Web',
    lote: '12',
    productos: [{ producto: 'Camisa', cantidad: 2, precioUnitario: 1000 }],
    valorBruto: 2000,
    valorNeto: 2100,
    valorAdicional: 100,
  };

  servicio.crear(datos).subscribe();

  const peticion = http.expectOne(RUTAS_API.ventas);

  expect(peticion.request.method).toBe('POST');
  expect(peticion.request.body).toEqual(datos);

  peticion.flush({ id: 1 });
});

it('solicita al servidor la pagina, el limite y los filtros del listado', () => {
  servicio.listarPagina({ plataforma: 'Shopify' }, 2, 10).subscribe((respuesta) => {
    expect(respuesta.total).toBe(3292);
    expect(respuesta.ventas).toEqual([]);
  });
  const peticion = http.expectOne((r) => r.url === RUTAS_API.ventas);
  expect(peticion.request.params.get('pagina')).toBe('2');
  expect(peticion.request.params.get('limite')).toBe('10');
  expect(peticion.request.params.get('plataforma')).toBe('Shopify');
  peticion.flush({ ventas: [], total: 3292, pagina: 2, limite: 10 });
});

it('la consulta paginada empieza por diez registros y comunica errores', () => {
  servicio.listarPagina().subscribe({ error: (error: Error) => expect(error.message).toBe('No se pudo conectar con el servidor. Inténtalo nuevamente.') });
  const peticion = http.expectOne((r) => r.url === RUTAS_API.ventas);
  expect(peticion.request.params.get('pagina')).toBe('1');
  expect(peticion.request.params.get('limite')).toBe('10');
  peticion.flush({ error: 'Sin conexion' }, { status: 503, statusText: 'Unavailable' });
});

it('el historial pide solo las opciones de sus filtros', () => {
  const servicio = TestBed.inject(VentaService);
  servicio.opcionesHistorial().subscribe();
  const peticion = http.expectOne((r) => r.url === RUTAS_API.ventas + '/opciones');
  expect(peticion.request.params.get('historial')).toBe('true');
  peticion.flush({});
});

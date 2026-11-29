import { Compra } from '../../models/compra';
import { TestBed, ComponentFixture } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { Router } from '@angular/router';

import { AppModule } from '../../app-module';
import { ComprasComponent } from './compras.component';
import { RUTAS_API } from '../../services/api';
import { AuthService } from '../../services/auth.service';

const registros = [
  {
    id: 1,
    numeroFactura: 'F1',
    numeroLote: '12',
    proveedor: 'Proveedor de Prueba',
    fechaCompra: '2026-10-07T12:00',
    tipoPago: 'Tarjeta',
    tipoContenido: 'Ropa',
    productos: [{ producto: 'Camisa', cantidad: 10 }],
    compraBruta: 1000,
    impuesto: 190,
    compraNeta: 1190,
  },
];
const pagina = (compras: Compra[], total = compras.length, actual = 1) => ({ compras, total, pagina: actual, limite: 10 });
let fixture: ComponentFixture<ComprasComponent>;
let http: HttpTestingController;
let navegar: ReturnType<typeof vi.spyOn>;

beforeEach(async () => {
  TestBed.configureTestingModule({
    imports: [AppModule, ComprasComponent],
    providers: [provideHttpClient(), provideHttpClientTesting()],
  });
  TestBed.inject(AuthService).sesion = { token: 'prueba', id: 1, nombre: 'Ana', rol: 'Administrador' };
  http = TestBed.inject(HttpTestingController);
  navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  fixture = TestBed.createComponent(ComprasComponent);
  fixture.detectChanges();
  for (const peticion of http.match(() => true)) {
    if (peticion.request.url.endsWith('/opciones'))
      peticion.flush({
        proveedores: ['Proveedor de Prueba'],
        tiposPago: ['Tarjeta'],
        tiposContenido: ['Ropa'],
        productos: ['Camisa'],
        plataformas: ['Web'],
        lotes: ['12'],
      });
    else if (peticion.request.url.endsWith('/resumen'))
      peticion.flush({
        fechaActual: '2026-10-07T12:00',
        compraBruta: 1000,
        compraNeta: 1190,
        impuestosTotales: 190,
        ventaNeta: 2100,
        totalAdicional: 100,
        promedioVenta: 20,
        productosDisponibles: 8,
      });
    else if (peticion.request.url === RUTAS_API.compras) peticion.flush(pagina(registros));
    else peticion.flush([{ id: 1, nombre: 'Tarjeta' }]);
  }

  await fixture.whenStable();
});

afterEach(() => http.verify());

it('muestra la respuesta recibida por http', () => {
  expect(fixture.componentInstance.compras.length).toBe(1);
});

it('vuelve a consultar al aplicar un filtro', () => {
  fixture.componentInstance.filtros.numeroFactura = 'F1';
  fixture.componentInstance.cargarCompras();

  const peticion = http.expectOne((r) => r.url === RUTAS_API.compras);

  expect(peticion.request.params.get('numeroFactura')).toBe('F1');

  peticion.flush(pagina([]));

  expect(fixture.componentInstance.compras).toEqual([]);
});

it('muestra el error de carga recibido del backend', async () => {
  fixture.componentInstance.cargarCompras();
  for (const peticion of http.match(() => true))
    peticion.flush({ error: 'No se pudo cargar' }, { status: 500, statusText: 'Error' });

  await fixture.whenStable();

  expect(fixture.componentInstance.mensajeError).toBe('No se pudo cargar');
});

it('limpia el aviso de error cuando vuelve a buscar compras correctamente', async () => {
  fixture.componentInstance.cargarCompras();
  http.expectOne((r) => r.url === RUTAS_API.compras).flush(
    { error: 'Error interno del servidor' }, { status: 500, statusText: 'Error' },
  );
  await fixture.whenStable();
  expect(fixture.nativeElement.querySelector('[role="alert"]')).not.toBeNull();

  fixture.componentInstance.cargarCompras();
  http.expectOne((r) => r.url === RUTAS_API.compras).flush(pagina(registros));
  await fixture.whenStable();

  expect(fixture.componentInstance.mensajeError).toBe('');
  expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();
});

it('conserva para el pdf los filtros de la última búsqueda exitosa', async () => {
  fixture.componentInstance.filtros.proveedor = 'Proveedor de Prueba';
  fixture.componentInstance.cargarCompras();
  http.expectOne((r) => r.url === RUTAS_API.compras).flush(pagina(registros));
  await fixture.whenStable();

  fixture.componentInstance.filtros.proveedor = 'Otro proveedor';
  fixture.componentInstance.cargarCompras();
  http.expectOne((r) => r.url === RUTAS_API.compras).flush(
    { error: 'No se pudo cargar' }, { status: 500, statusText: 'Error' },
  );
  await fixture.whenStable();

  fixture.componentInstance.exportarPdf();
  const peticion = http.expectOne((r) => r.url === RUTAS_API.compras + '/pdf');
  expect(peticion.request.params.get('proveedor')).toBe('Proveedor de Prueba');
  peticion.flush(null, { status: 500, statusText: 'Error' });
});

it('muestra la fecha y los montos entregados por la API con sus formatos', () => {
  fixture.detectChanges();

  const texto = fixture.nativeElement.textContent;

  expect(texto).toContain('Oct 7, 2026 12:00');
  expect(texto).toContain('$1.000');
  expect(texto).toContain('$1.190');
});


it('el usuario registra pero no consulta metricas ni ve acciones de modificacion', async () => {
  fixture.destroy();
  TestBed.inject(AuthService).sesion = { token: 'prueba', id: 2, nombre: 'Luis', rol: 'Usuario' };
  const pantalla = TestBed.createComponent(ComprasComponent);
  pantalla.detectChanges();
  http.expectNone(RUTAS_API.compras + '/resumen');
  for (const peticion of http.match(() => true)) {
    if (peticion.request.url.endsWith('/opciones')) peticion.flush({});
    else peticion.flush(pagina(registros));
  }
  await pantalla.whenStable();
  expect(pantalla.nativeElement.querySelector('a[href="/compras/nueva"]')).not.toBeNull();
  expect(pantalla.nativeElement.querySelector('app-tarjeta-resumen')).toBeNull();
  expect(pantalla.nativeElement.querySelector('app-botones-acciones')).toBeNull();
});

it('el administrador conserva metricas y acciones de modificacion', () => {
  expect(fixture.nativeElement.querySelector('app-tarjeta-resumen')).not.toBeNull();
  expect(fixture.nativeElement.querySelector('app-botones-acciones')).not.toBeNull();
});

it('muestra una fila por compra con sus unidades y el resto de productos', () => {
  fixture.componentInstance.cargarCompras();
  http.expectOne((r) => r.url === RUTAS_API.compras).flush(pagina([
    {
      ...registros[0],
      productos: [
        { producto: 'Camisa', cantidad: 10 },
        { producto: 'Poncho', cantidad: 5 },
      ],
    },
  ]));
  fixture.detectChanges();

  const filas = fixture.nativeElement.querySelectorAll('tbody tr');

  expect(filas.length).toBe(1);
  expect(filas[0].textContent).toContain('y 1 más');
  expect(filas[0].textContent).toContain('15');
});

it('abre el detalle de la compra con precio y subtotal por linea', () => {
  fixture.componentInstance.cargarCompras();
  http.expectOne((r) => r.url === RUTAS_API.compras).flush(pagina([
    {
      ...registros[0],
      productos: [
        { producto: 'Camisa', cantidad: 10, precioUnitario: 100, subtotal: 1000 },
        { producto: 'Poncho', cantidad: 2, precioUnitario: null, subtotal: null },
      ],
    },
  ]));
  fixture.detectChanges();
  fixture.nativeElement.querySelector('button[title="Ver detalle"]').click();
  fixture.detectChanges();

  const dialogo = fixture.nativeElement.querySelector('[role="dialog"]');

  expect(dialogo.textContent).toContain('Camisa');
  expect(dialogo.textContent).toContain('$1.000');
  expect(dialogo.textContent).toContain('Sin precio registrado');

  dialogo.querySelector('button').click();
  fixture.detectChanges();

  expect(fixture.nativeElement.querySelector('[role="dialog"]')).toBeNull();
});


it('solicita diez registros al avanzar y conserva el total del servidor', async () => {
  fixture.componentInstance.cargarCompras();
  const primera = http.expectOne((r) => r.url === RUTAS_API.compras);
  expect(primera.request.params.get('pagina')).toBe('1');
  expect(primera.request.params.get('limite')).toBe('10');
  primera.flush(pagina(registros, 21));
  await fixture.whenStable();
  const siguiente = () => (Array.from(fixture.nativeElement.querySelectorAll('app-tabla-contenido button')) as HTMLButtonElement[])
    .find((boton) => boton.textContent?.trim() === 'Siguiente')!;
  siguiente().click();
  const segunda = http.expectOne((r) => r.url === RUTAS_API.compras);
  expect(segunda.request.params.get('pagina')).toBe('2');
  segunda.flush(pagina([{ ...registros[0], id: 11, numeroFactura: 'F11' }], 21, 2));
  await fixture.whenStable();
  expect(fixture.nativeElement.querySelector('tbody tr td').textContent).toBe('F11');
  expect(fixture.componentInstance.totalRegistros).toBe(21);
  siguiente().click();
  http.expectOne((r) => r.url === RUTAS_API.compras)
    .flush(pagina([{ ...registros[0], id: 21, numeroFactura: 'F21' }], 21, 3));
  await fixture.whenStable();
  expect(siguiente().disabled).toBe(true);
});

it('conserva los filtros aplicados al cambiar de pagina y vuelve a la primera al buscar', () => {
  fixture.componentInstance.filtros.proveedor = 'Shopify';
  fixture.componentInstance.cargarCompras();
  http.expectOne((r) => r.url === RUTAS_API.compras).flush(pagina(registros, 21));
  fixture.componentInstance.filtros.proveedor = 'WhatsApp';
  fixture.componentInstance.cambiarPagina(2);
  const segunda = http.expectOne((r) => r.url === RUTAS_API.compras);
  expect(segunda.request.params.get('proveedor')).toBe('Shopify');
  segunda.flush(pagina(registros, 21, 2));
  fixture.componentInstance.cargarCompras();
  const nueva = http.expectOne((r) => r.url === RUTAS_API.compras);
  expect(nueva.request.params.get('pagina')).toBe('1');
  expect(nueva.request.params.get('proveedor')).toBe('WhatsApp');
  nueva.flush(pagina([]));
  expect(fixture.componentInstance.paginaActual).toBe(1);
  expect(fixture.componentInstance.totalRegistros).toBe(0);
});

it('exporta el pdf con los filtros aplicados y lo descarga', () => {
  const crearUrl = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:pdf');
  const liberarUrl = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
  const clic = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

  fixture.componentInstance.filtros.proveedor = 'Proveedor de Prueba';
  fixture.componentInstance.cargarCompras();
  http.expectOne((r) => r.url === RUTAS_API.compras).flush(pagina(registros));
  fixture.componentInstance.filtros.proveedor = 'Escrito sin aplicar';

  const boton = (Array.from(fixture.nativeElement.querySelectorAll('button')) as HTMLButtonElement[]).find(
    (b) => b.textContent?.trim() === 'Exportar a PDF',
  )!;
  boton.click();
  fixture.componentInstance.exportarPdf();

  const peticion = http.expectOne((r) => r.url === RUTAS_API.compras + '/pdf');

  expect(peticion.request.params.get('proveedor')).toBe('Proveedor de Prueba');
  expect(peticion.request.responseType).toBe('blob');
  expect(fixture.componentInstance.exportando).toBe(true);

  peticion.flush(new Blob(['%PDF-'], { type: 'application/pdf' }));

  expect(crearUrl).toHaveBeenCalled();
  expect(clic).toHaveBeenCalledTimes(1);
  expect(liberarUrl).toHaveBeenCalledWith('blob:pdf');
  expect(fixture.componentInstance.exportando).toBe(false);
});

it('muestra un error si no se puede generar el pdf', () => {
  fixture.componentInstance.exportarPdf();
  http
    .expectOne((r) => r.url === RUTAS_API.compras + '/pdf')
    .flush(new Blob(), { status: 500, statusText: 'Error' });

  expect(fixture.componentInstance.mensajeError).toBe('No se pudo completar la solicitud. Intenta nuevamente.');
  expect(fixture.componentInstance.exportando).toBe(false);
});

it('cancela consultas anteriores y no solicita paginas inexistentes', () => {
  fixture.componentInstance.cambiarPagina(0);
  fixture.componentInstance.cambiarPagina(999);
  http.expectNone((r) => r.url === RUTAS_API.compras);
  fixture.componentInstance.cargarCompras();
  const anterior = http.expectOne((r) => r.url === RUTAS_API.compras);
  fixture.componentInstance.cargarCompras();
  expect(anterior.cancelled).toBe(true);
  const ultima = http.expectOne((r) => r.url === RUTAS_API.compras);
  fixture.destroy();
  expect(ultima.cancelled).toBe(true);
});

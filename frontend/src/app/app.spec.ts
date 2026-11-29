import { TestBed } from '@angular/core/testing';
import { RouterTestingHarness } from '@angular/router/testing';
import { App } from './app';
import { AppModule } from './app-module';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthService } from './services/auth.service';

it('mantiene el contenedor de navegacion del frontend', async () => {
  TestBed.configureTestingModule({ imports: [AppModule], providers: [provideHttpClientTesting()] });

  const fixture = TestBed.createComponent(App);

  fixture.detectChanges();
  await fixture.whenStable();

  expect(fixture.nativeElement.querySelector('router-outlet')).not.toBeNull();
});

it('carga cada pantalla autenticada bajo el menu al abrir su ruta', async () => {
  TestBed.configureTestingModule({
    imports: [AppModule],
    providers: [
      provideHttpClientTesting(),
      { provide: AuthService, useValue: { sesion: { rol: 'Administrador' } } },
    ],
  });
  const navegador = await RouterTestingHarness.create('/login');
  expect(navegador.routeNativeElement?.querySelector('form')).not.toBeNull();

  const pantallas = [
    ['dashboard', 'dashboard'],
    ['cuentas', 'administrar-cuentas'],
    ['ventas', 'ventas'],
    ['ventas/nueva', 'nueva-venta'],
    ['compras', 'compras'],
    ['compras/nueva', 'nueva-compra'],
    ['inventario', 'inventario'],
    ...['productos', 'categorias-producto', 'proveedores', 'plataformas', 'tipos-contenido', 'tipos-pago']
      .map((nombre) => ['catalogos/' + nombre, nombre]),
  ];

  for (const [ruta, nombre] of pantallas) {
    await navegador.navigateByUrl('/' + ruta);
    expect(navegador.routeNativeElement?.querySelector('app-sidebar')).toBeTruthy();
    expect(navegador.routeNativeElement?.querySelector('app-' + nombre)).toBeTruthy();
  }
});

it('redirige al login al abrir una pantalla protegida sin sesion', async () => {
  TestBed.configureTestingModule({
    imports: [AppModule],
    providers: [
      provideHttpClientTesting(),
      { provide: AuthService, useValue: { sesion: null } },
    ],
  });
  const navegador = await RouterTestingHarness.create('/ventas');
  expect(navegador.routeNativeElement?.tagName).toBe('APP-LOGIN');
});

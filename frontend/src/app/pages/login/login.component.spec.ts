import { TestBed } from '@angular/core/testing';
import { AppModule } from '../../app-module';
import { LoginComponent } from './login.component';
import { AuthService } from '../../services/auth.service';
import { Router } from '@angular/router';
import { of, throwError, Subject } from 'rxjs';

const claveDePrueba = crypto.getRandomValues(new Uint32Array(4)).join('-');

it('valida correo antes de enviar credenciales y navega al responder el backend', async () => {
  const auth = { iniciarSesion: vi.fn(() => of({ id: 7, nombre: 'Ana', rol: 'Usuario' })) };

  TestBed.configureTestingModule({
    imports: [AppModule],
    providers: [{ provide: AuthService, useValue: auth }],
  });

  const fixture = TestBed.createComponent(LoginComponent);
  const componente = fixture.componentInstance;
  const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

  componente.iniciarSesion();

  expect(auth.iniciarSesion).not.toHaveBeenCalled();

  componente.credenciales = { correo: 'incorrecto', contrasena: claveDePrueba };
  componente.iniciarSesion();

  expect(auth.iniciarSesion).not.toHaveBeenCalled();

  componente.credenciales = { correo: 'ana@correo.cl', contrasena: claveDePrueba };
  componente.iniciarSesion();

  expect(auth.iniciarSesion).toHaveBeenCalledWith(componente.credenciales);
  expect(navegar).toHaveBeenCalledWith(['/inventario']);

  fixture.detectChanges();
  await fixture.whenStable();

  expect(fixture.nativeElement.querySelector('input[type="password"]')).not.toBeNull();

  componente.mostrarContrasena = true;
  componente.refrescar();
  await fixture.whenStable();

  expect(fixture.nativeElement.querySelector('input[type="password"]')).toBeNull();
});

it('muestra error de credenciales sin navegar', async () => {
  TestBed.configureTestingModule({
    imports: [AppModule],
    providers: [
      {
        provide: AuthService,
        useValue: { iniciarSesion: () => throwError(() => new Error('Credenciales incorrectas')) },
      },
    ],
  });

  const fixture = TestBed.createComponent(LoginComponent);
  const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

  fixture.componentInstance.credenciales = { correo: 'ana@correo.cl', contrasena: claveDePrueba + '-incorrecta' };
  fixture.componentInstance.iniciarSesion();
  fixture.detectChanges();
  await fixture.whenStable();

  expect(fixture.nativeElement.textContent).toContain('Credenciales incorrectas');
  expect(navegar).not.toHaveBeenCalled();
});

it('el administrador entra a las metricas financieras', () => {
  TestBed.configureTestingModule({
    imports: [AppModule],
    providers: [{ provide: AuthService, useValue: { iniciarSesion: () => of({ rol: 'Administrador' }) } }],
  });
  const fixture = TestBed.createComponent(LoginComponent);
  const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  fixture.componentInstance.credenciales = { correo: 'admin@correo.cl', contrasena: claveDePrueba };
  fixture.componentInstance.iniciarSesion();
  expect(navegar).toHaveBeenCalledWith(['/dashboard']);
});

it('muestra un error si falla la navegacion despues del login', async () => {
  TestBed.configureTestingModule({
    imports: [AppModule],
    providers: [{ provide: AuthService, useValue: { iniciarSesion: () => of({ rol: 'Usuario' }) } }],
  });
  const fixture = TestBed.createComponent(LoginComponent);
  vi.spyOn(TestBed.inject(Router), 'navigate').mockRejectedValue(new Error('No se pudo navegar'));
  fixture.componentInstance.credenciales = { correo: 'ana@correo.cl', contrasena: claveDePrueba };
  fixture.componentInstance.iniciarSesion();
  await fixture.whenStable();
  expect(fixture.nativeElement.textContent).toContain('No se pudo abrir el sistema');
});

it('limpia el error anterior mientras espera la respuesta del nuevo intento', async () => {
  const respuesta = new Subject();
  const auth = {
    iniciarSesion: vi.fn()
      .mockReturnValueOnce(throwError(() => new Error('Credenciales incorrectas')))
      .mockReturnValueOnce(respuesta),
  };
  TestBed.configureTestingModule({
    imports: [AppModule],
    providers: [{ provide: AuthService, useValue: auth }],
  });
  const fixture = TestBed.createComponent(LoginComponent);
  const componente = fixture.componentInstance;
  componente.credenciales = { correo: 'ana@correo.cl', contrasena: claveDePrueba };
  componente.iniciarSesion();
  fixture.detectChanges();
  await fixture.whenStable();
  expect(fixture.nativeElement.textContent).toContain('Credenciales incorrectas');
  componente.iniciarSesion();
  fixture.detectChanges();
  await fixture.whenStable();
  expect(componente.mensajeError).toBe('');
  expect(fixture.nativeElement.textContent).not.toContain('Credenciales incorrectas');
  expect(auth.iniciarSesion).toHaveBeenCalledTimes(2);
  respuesta.complete();
});

it('avisa durante la conexion, evita duplicados y habilita el boton tras un error', async () => {
  const respuesta = new Subject();
  const auth = { iniciarSesion: vi.fn(() => respuesta) };
  TestBed.configureTestingModule({ imports: [AppModule], providers: [{ provide: AuthService, useValue: auth }] });
  const fixture = TestBed.createComponent(LoginComponent);
  const componente = fixture.componentInstance;
  componente.credenciales = { correo: 'ana@correo.cl', contrasena: claveDePrueba };
  componente.iniciarSesion();
  componente.iniciarSesion();
  fixture.detectChanges();
  expect(auth.iniciarSesion).toHaveBeenCalledTimes(1);
  expect(fixture.nativeElement.querySelector('[role="status"]').textContent).toContain('Conectando al servidor');
  expect(fixture.nativeElement.querySelector('button[type="submit"]').disabled).toBe(true);
  respuesta.error(new Error('No se pudo conectar con el servidor. Inténtalo nuevamente.'));
  fixture.detectChanges();
  expect(fixture.nativeElement.querySelector('[role="status"]')).toBeNull();
  expect(fixture.nativeElement.querySelector('button[type="submit"]').disabled).toBe(false);
  expect(fixture.nativeElement.textContent).toContain('No se pudo conectar con el servidor. Inténtalo nuevamente.');
});

import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { RutValidatorDirective } from './validators/rut.validator';
import { TelefonoValidatorDirective } from './validators/telefono.validator';
import { CorreoValidatorDirective } from './validators/correo.validator';
import { NombreValidatorDirective } from './validators/nombre.validator';
import { ContrasenaValidatorDirective } from './validators/contrasena.validator';
import { FechaPipe } from './pipes/fecha.pipe';
import { PesosPipe } from './pipes/pesos.pipe';
import { RutPipe } from './pipes/rut.pipe';
import { TelefonoPipe } from './pipes/telefono.pipe';
import { InicialesPipe } from './pipes/iniciales.pipe';
import { NombrePropioPipe } from './pipes/nombre-propio.pipe';
import { SidebarComponent } from './components/sidebar/sidebar.component';
import { TablaContenidoComponent } from './components/tabla-contenido/tabla-contenido.component';
import { BotonesAccionesComponent } from './components/botones-acciones/botones-acciones.component';
import { TarjetaResumenComponent } from './components/tarjeta-resumen/tarjeta-resumen.component';
import { TablaProductosComponent } from './components/tabla-productos/tabla-productos.component';

const elementos = [
  RutValidatorDirective,
  TelefonoValidatorDirective,
  CorreoValidatorDirective,
  NombreValidatorDirective,
  ContrasenaValidatorDirective,
  FechaPipe,
  PesosPipe,
  RutPipe,
  TelefonoPipe,
  InicialesPipe,
  NombrePropioPipe,
  SidebarComponent,
  TablaContenidoComponent,
  BotonesAccionesComponent,
  TarjetaResumenComponent,
  TablaProductosComponent,
];

@NgModule({
  declarations: elementos,
  imports: [CommonModule, FormsModule, RouterModule],
  exports: [CommonModule, FormsModule, RouterModule, ...elementos],
})
export class UiCompartidaModule {}

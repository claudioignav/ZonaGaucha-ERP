import { authGuard, adminGuard } from './services/auth.guard';
import { NgModule, inject } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { LoginComponent } from './pages/login/login.component';
import { AuthService } from './services/auth.service';
import { rutaInicio } from './models/permisos';

const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },
  { path: 'inicio', redirectTo: () => rutaInicio(inject(AuthService).sesion?.rol) },
  {
    path: '',
    loadComponent: () => import('./components/layout/layout.component').then((m) => m.LayoutComponent),
    canActivate: [authGuard],
    canActivateChild: [authGuard],
    children: [
      {
        path: 'dashboard',
        canActivate: [adminGuard],
        loadComponent: () => import('./pages/dashboard/dashboard.component').then((m) => m.DashboardComponent),
      },
      {
        path: 'cuentas',
        canActivate: [adminGuard],
        loadComponent: () => import('./pages/administrar-cuentas/administrar-cuentas.component').then((m) => m.AdministrarCuentasComponent),
      },
      {
        path: 'ventas',
        children: [
          {
            path: '',
            loadComponent: () => import('./pages/ventas/ventas.component').then((m) => m.VentasComponent),
          },
          {
            path: 'nueva',
            loadComponent: () => import('./pages/nueva-venta/nueva-venta.component').then((m) => m.NuevaVentaComponent),
          },
        ],
      },
      {
        path: 'compras',
        children: [
          {
            path: '',
            loadComponent: () => import('./pages/compras/compras.component').then((m) => m.ComprasComponent),
          },
          {
            path: 'nueva',
            loadComponent: () => import('./pages/nueva-compra/nueva-compra.component').then((m) => m.NuevaCompraComponent),
          },
        ],
      },
      {
        path: 'inventario',
        loadComponent: () => import('./pages/inventario/inventario.component').then((m) => m.InventarioComponent),
      },
      {
        path: 'catalogos',
        children: [
          { path: '', redirectTo: 'productos', pathMatch: 'full' },
          {
            path: 'productos',
            loadComponent: () => import('./pages/productos/productos.component').then((m) => m.ProductosComponent),
          },
          {
            path: 'categorias-producto',
            loadComponent: () => import('./pages/categorias-producto/categorias-producto.component').then((m) => m.CategoriasProductoComponent),
          },
          {
            path: 'proveedores',
            loadComponent: () => import('./pages/proveedores/proveedores.component').then((m) => m.ProveedoresComponent),
          },
          {
            path: 'plataformas',
            loadComponent: () => import('./pages/plataformas/plataformas.component').then((m) => m.PlataformasComponent),
          },
          {
            path: 'tipos-contenido',
            loadComponent: () => import('./pages/tipos-contenido/tipos-contenido.component').then((m) => m.TiposContenidoComponent),
          },
          {
            path: 'tipos-pago',
            loadComponent: () => import('./pages/tipos-pago/tipos-pago.component').then((m) => m.TiposPagoComponent),
          },
        ],
      },
    ],
  },
  { path: '**', redirectTo: 'login' },
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule],
})
export class AppRoutingModule {}

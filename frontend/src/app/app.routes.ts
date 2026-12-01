import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Productos · Inventario',
    loadComponent: () =>
      import('./features/products/products-page').then((m) => m.ProductsPage),
  },
  {
    path: 'dashboard',
    title: 'Dashboard · Inventario',
    loadComponent: () =>
      import('./features/dashboard/dashboard-page').then(
        (m) => m.DashboardPage,
      ),
  },
  { path: '**', redirectTo: '' },
];

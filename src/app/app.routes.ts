import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./spartan-demo/spartan-demo').then((m) => m.SpartanDemo),
  },
  {
    path: 'dashboard',
    loadComponent: () => import('./dashboard/dashboard').then((m) => m.Dashboard),
  },
  {
    path: 'table-demo',
    loadComponent: () => import('./table-demo/table-demo').then((m) => m.TableDemo),
  },
  {
    path: 'modern-table',
    loadComponent: () => import('./modern-table/modern-table').then((m) => m.ModernTable),
  },
];

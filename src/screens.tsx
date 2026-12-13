import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

type L = LazyExoticComponent<ComponentType>;
/** Full path -> screen. Paths missing here render the polished placeholder. */
export const SCREENS: Record<string, L> = {
  '/home': lazy(() => import('./pages/home/Overview')),
  '/home/activity': lazy(() => import('./pages/home/Activity')),
  '/home/attention': lazy(() => import('./pages/home/Attention')),
  '/sales': lazy(() => import('./pages/sales/Overview')),
  '/sales/invoices': lazy(() => import('./pages/sales/Invoices')),
};
export const EXTRA: Record<string, L> = {
  '/sales/new': lazy(() => import('./pages/sales/NewBill')),
  '/sales/confirmed/:id': lazy(() => import('./pages/sales/BillConfirmed')),
};
export const BARE: Record<string, L> = {
  '/invoice/:id': lazy(() => import('./pages/sales/PrintInvoice')),
};

import { lazy as reactLazy, type ComponentType, type LazyExoticComponent } from 'react';

const factories: (() => Promise<unknown>)[] = [];
function lazy(f: () => Promise<{ default: ComponentType }>) {
  factories.push(f);
  return reactLazy(f);
}
/** Warm every screen in the background so later navigation is instant. */
export function prefetchScreens() {
  let i = 0;
  const next = () => {
    if (i >= factories.length) return;
    factories[i++]!().catch(() => undefined).finally(() => setTimeout(next, 30));
  };
  setTimeout(next, 1200);
}

type L = LazyExoticComponent<ComponentType>;
/** Full path -> screen. Paths missing here render the polished placeholder. */
export const SCREENS: Record<string, L> = {
  '/home': lazy(() => import('./pages/home/Overview')),
  '/home/activity': lazy(() => import('./pages/home/Activity')),
  '/home/attention': lazy(() => import('./pages/home/Attention')),
  '/sales': lazy(() => import('./pages/sales/Overview')),
  '/sales/invoices': lazy(() => import('./pages/sales/Invoices')),
  '/sales/orders': lazy(() => import('./pages/sales/Orders')),
  '/sales/secondary': lazy(() => import('./pages/sales/Secondary')),
  '/sales/returns': lazy(() => import('./pages/sales/Returns')),
  '/sales/notes': lazy(() => import('./pages/sales/Notes')),
  '/sales/challans': lazy(() => import('./pages/sales/Challans')),
  '/sales/eway': lazy(() => import('./pages/sales/Eway')),
  '/inventory': lazy(() => import('./pages/inventory/Overview')),
  '/inventory/products': lazy(() => import('./pages/inventory/Products')),
  '/inventory/batches': lazy(() => import('./pages/inventory/Batches')),
  '/inventory/grn': lazy(() => import('./pages/inventory/GRN')),
  '/inventory/adjustments': lazy(() => import('./pages/inventory/Adjustments')),
  '/inventory/ledger': lazy(() => import('./pages/inventory/Ledger')),
  '/stockists': lazy(() => import('./pages/stockists/Overview')),
  '/stockists/list': lazy(() => import('./pages/stockists/List')),
  '/stockists/stock': lazy(() => import('./pages/stockists/Stock')),
  '/stockists/statements': lazy(() => import('./pages/stockists/Statements')),
  '/stockists/reconciliation': lazy(() => import('./pages/stockists/Reconciliation')),
  '/accounts': lazy(() => import('./pages/accounts/Overview')),
  '/accounts/ledger': lazy(() => import('./pages/accounts/Ledger')),
  '/accounts/receipts': lazy(() => import('./pages/accounts/Receipts')),
  '/accounts/outstanding': lazy(() => import('./pages/accounts/Outstanding')),
  '/accounts/suppliers': lazy(() => import('./pages/accounts/Suppliers')),
  '/accounts/gst': lazy(() => import('./pages/accounts/GST')),
  '/doctors': lazy(() => import('./pages/doctors/Directory')),
  '/doctors/approvals': lazy(() => import('./pages/doctors/Approvals')),
  '/doctors/coverage': lazy(() => import('./pages/doctors/Coverage')),
  '/doctors/sales': lazy(() => import('./pages/doctors/Sales')),
  '/field': lazy(() => import('./pages/field/Live')),
  '/field/tours': lazy(() => import('./pages/field/Tours')),
  '/field/dcr': lazy(() => import('./pages/field/DCR')),
  '/field/performance': lazy(() => import('./pages/field/Performance')),
  '/field/approvals': lazy(() => import('./pages/field/Approvals')),
  '/audit': lazy(() => import('./pages/audit/Log')),
  '/audit/changes': lazy(() => import('./pages/audit/Changes')),
  '/audit/logins': lazy(() => import('./pages/audit/Logins')),
  '/audit/approvals': lazy(() => import('./pages/audit/Approvals')),
  '/audit/exports': lazy(() => import('./pages/audit/Exports')),
  '/reports': lazy(() => import('./pages/reports/Library')),
  '/reports/sales': lazy(() => import('./pages/reports/CatSales')),
  '/reports/stock': lazy(() => import('./pages/reports/CatStock')),
  '/reports/stockists': lazy(() => import('./pages/reports/CatStockists')),
  '/reports/field': lazy(() => import('./pages/reports/CatField')),
  '/reports/doctors': lazy(() => import('./pages/reports/CatDoctors')),
  '/reports/accounts': lazy(() => import('./pages/reports/CatAccounts')),
  '/reports/scheduled': lazy(() => import('./pages/reports/Scheduled')),
  '/reports/builder': lazy(() => import('./pages/reports/Builder')),
  '/insights': lazy(() => import('./pages/insights/Suggestions')),
  '/insights/reorder': lazy(() => import('./pages/insights/Reorder')),
  '/insights/expiry': lazy(() => import('./pages/insights/Expiry')),
  '/insights/collections': lazy(() => import('./pages/insights/Collections')),
  '/settings': lazy(() => import('./pages/settings/Products')),
  '/settings/employees': lazy(() => import('./pages/settings/Employees')),
  '/settings/manufacturer': lazy(() => import('./pages/settings/Manufacturer')),
  '/settings/users': lazy(() => import('./pages/settings/Users')),
  '/settings/company': lazy(() => import('./pages/settings/Company')),
};
export const EXTRA: Record<string, L> = {
  '/mr-app': lazy(() => import('./pages/mrapp/MRApp')),
  '/sales/new': lazy(() => import('./pages/sales/NewBill')),
  '/sales/confirmed/:id': lazy(() => import('./pages/sales/BillConfirmed')),
};
export const BARE: Record<string, L> = {
  '/invoice/:id': lazy(() => import('./pages/sales/PrintInvoice')),
};

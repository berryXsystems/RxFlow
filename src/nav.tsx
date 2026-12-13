import type { ReactNode } from 'react';

const I = ({ children }: { children: ReactNode }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">{children}</svg>
);
export const ICONS: Record<string, ReactNode> = {
  home: <I><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></I>,
  sales: <I><path d="M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2Z" /><path d="M9 8h6M9 12h6" /></I>,
  stockists: <I><path d="M2 6h12v10H2zM14 10h4l4 3v3h-8" /><circle cx="6" cy="18" r="2" /><circle cx="17" cy="18" r="2" /></I>,
  inventory: <I><path d="M21 8 12 3 3 8v8l9 5 9-5Z" /><path d="M3 8l9 5 9-5M12 13v8" /></I>,
  field: <I><path d="M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11Z" /><circle cx="12" cy="10" r="2.5" /></I>,
  doctors: <I><path d="M6 3v6a4 4 0 0 0 8 0V3" /><path d="M10 13v3a5 5 0 0 0 10 0v-2" /><circle cx="20" cy="12" r="2" /></I>,
  accounts: <I><rect x="3" y="6" width="18" height="13" rx="2" /><path d="M3 10h18M16 14h2" /></I>,
  reports: <I><path d="M4 20V10M10 20V4M16 20v-7M2 20h20" /></I>,
  insights: <I><path d="M12 3l1.8 4.7 4.7 1.8-4.7 1.8L12 16l-1.8-4.7-4.7-1.8 4.7-1.8Z" /></I>,
  audit: <I><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6Z" /><path d="m9 12 2 2 4-4" /></I>,
  settings: <I><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2" /></I>,
  phone: <I><rect x="7" y="2" width="10" height="20" rx="2" /><path d="M11 18h2" /></I>,
};

export type BadgeKey = 'ordersToBill' | 'pendingDoctors' | 'pendingStatements';
export interface NavItem { path: string; label: string; title: string; question: string; badge?: BadgeKey | number; badgeTone?: 'amber' | 'blue'; external?: boolean; divider?: boolean }
export interface Area { id: string; rail: string; title: string; tagline: string; base: string; cta?: { label: string; to: string }; items: NavItem[]; color: string }

export const AREAS: Area[] = [
  {
    id: 'home', rail: 'Home', title: 'Command Center', tagline: 'How is the business doing?', base: '/home', color: '#0F766E',
    items: [
      { path: '', label: 'Business overview', title: 'Business overview', question: 'How is the business doing?' },
      { path: 'activity', label: 'What happened', title: 'What happened in this period', question: 'Every bill, receipt, delivery and approval in the period' },
      { path: 'attention', label: 'Needs attention', title: 'Needs your attention', question: 'Things that will cost money if nobody acts' },
    ],
  },
  {
    id: 'sales', rail: 'Sales', title: 'Sales & Billing', tagline: 'Bills, orders and secondary sales', base: '/sales', color: '#0F766E', cta: { label: '+ New bill', to: '/sales/new' },
    items: [
      { path: '', label: 'Overview', title: 'How sales flowed', question: "What did we sell, and what's left to bill?" },
      { path: 'invoices', label: 'Invoices', title: 'Invoices', question: 'Every bill raised, on credit' },
      { path: 'orders', label: 'Orders to bill', title: 'Orders to bill', question: 'MR orders waiting for the office', badge: 'ordersToBill', badgeTone: 'amber' },
      { path: 'secondary', label: 'Daily secondary sales', title: 'Daily secondary sales', question: 'What stockists sold to doctors, as logged by MRs' },
      { path: 'returns', label: 'Sales returns', title: 'Sales returns', question: 'Stock that came back, and why' },
      { path: 'notes', label: 'Credit / debit notes', title: 'Credit / debit notes', question: 'Adjustments to party balances' },
      { path: 'challans', label: 'Challans & samples', title: 'Challans & samples', question: 'Physician samples and delivery challans' },
      { path: 'eway', label: 'E-way bills', title: 'E-way bills', question: 'Bills above ₹50,000 moving by road' },
      { path: '/reports/sales', label: 'Sales reports ↗', title: '', question: '', external: true, divider: true },
    ],
  },
  {
    id: 'stockists', rail: 'Stockists', title: 'Stockists', tagline: 'Distribution and month-end', base: '/stockists', color: '#0F766E',
    items: [
      { path: '', label: 'Overview & leaderboard', title: 'Which stockists are performing?', question: 'Purchases, sales and dues by stockist' },
      { path: 'list', label: 'Stockist list', title: 'Stockists', question: 'Every distributor, with profile and history' },
      { path: 'stock', label: 'Stock at stockists', title: 'Stock at stockists', question: 'What is sitting with each stockist right now' },
      { path: 'statements', label: 'Month-end statements', title: 'Month-end statements', question: 'Opening + received − sold = closing', badge: 'pendingStatements', badgeTone: 'amber' },
      { path: 'reconciliation', label: 'Reconciliation', title: 'Secondary sales reconciliation', question: 'MR-logged sales vs what stockists report' },
    ],
  },
  {
    id: 'inventory', rail: 'Inventory', title: 'Inventory', tagline: 'HQ stock, batches and expiry', base: '/inventory', color: '#0F766E', cta: { label: '+ Receive stock (GRN)', to: '/inventory/grn?new=1' },
    items: [
      { path: '', label: 'Overview', title: "What's running out or expiring?", question: 'Stock health at HQ' },
      { path: 'products', label: 'Stock by product', title: 'Stock by product', question: 'Units, value and days of cover' },
      { path: 'batches', label: 'Batches & expiry', title: 'Batches & expiry', question: 'Every batch with days to expiry' },
      { path: 'grn', label: 'Purchases / GRN', title: 'Purchases / GRN', question: 'Stock received from the manufacturer' },
      { path: 'adjustments', label: 'Stock adjustments', title: 'Stock adjustments', question: 'Breakage, counts and samples' },
      { path: 'ledger', label: 'Stock movement ledger', title: 'Stock movement ledger', question: 'Every unit in and out of HQ' },
    ],
  },
  {
    id: 'field', rail: 'Field', title: 'Field Force', tagline: 'MRs, tour plans and visits', base: '/field', color: '#0369A1', cta: { label: '+ New tour plan', to: '/field/tours?new=1' },
    items: [
      { path: '', label: 'Live today', title: 'What are my MRs doing today?', question: 'Live from the CBO app' },
      { path: 'tours', label: 'Tour plans', title: 'Tour plans', question: 'Who visits whom, and when' },
      { path: 'dcr', label: 'DCR & visits', title: 'DCR & visits', question: 'Daily call reports from the CBO app' },
      { path: 'performance', label: 'MR performance & targets', title: 'MR performance & targets', question: 'Sales credited vs target' },
      { path: 'approvals', label: 'Doctor approvals', title: 'Doctor approvals', question: 'New doctors added by MRs', badge: 'pendingDoctors', badgeTone: 'blue' },
      { path: '/mr-app', label: 'MR app (CBO) ↗', title: '', question: '', external: true, divider: true },
    ],
  },
  {
    id: 'doctors', rail: 'Doctors', title: 'Doctors', tagline: 'Directory, coverage and sales', base: '/doctors', color: '#0369A1',
    items: [
      { path: '', label: 'Doctor directory', title: 'Doctor directory', question: 'Every approved doctor and who covers them' },
      { path: 'approvals', label: 'Pending approvals', title: 'Pending approvals', question: 'Doctors added in the CBO app, waiting for HQ', badge: 'pendingDoctors', badgeTone: 'blue' },
      { path: 'coverage', label: 'Coverage & frequency', title: 'Coverage & visit frequency', question: 'Are the right doctors being visited?' },
      { path: 'sales', label: 'Doctor-wise sales', title: 'Doctor-wise sales', question: 'Which doctors drive sales?' },
    ],
  },
  {
    id: 'accounts', rail: 'Accounts', title: 'Accounts', tagline: 'Receivables, payables and GST', base: '/accounts', color: '#0369A1', cta: { label: '+ Record receipt', to: '/accounts/receipts?new=1' },
    items: [
      { path: '', label: 'Overview', title: 'Who owes us, and for how long?', question: 'Receivables with ageing' },
      { path: 'ledger', label: 'Party ledger', title: 'Party ledger', question: 'Bills, receipts and notes for one party' },
      { path: 'receipts', label: 'Receipts', title: 'Receipts', question: 'Cheque · NEFT · UPI' },
      { path: 'outstanding', label: 'Outstanding & ageing', title: 'Outstanding & ageing', question: '0–30, 31–60, 61–90 and 90+ days' },
      { path: 'suppliers', label: 'Supplier payments', title: 'Supplier payments', question: 'What we owe the manufacturer' },
      { path: 'gst', label: 'GST export for CA', title: 'GST export for CA', question: 'GSTR-1 ready Excel' },
    ],
  },
  {
    id: 'reports', rail: 'Reports', title: 'Reports', tagline: 'Every number, ready to export', base: '/reports', color: '#0369A1', cta: { label: '+ Build a report', to: '/reports/builder' },
    items: [
      { path: '', label: 'Report library', title: 'Report library', question: 'Give me the numbers, exported' },
      { path: 'sales', label: 'Sales reports', title: 'Sales reports', question: 'Product · HQ · MR · stockist · doctor', badge: 9, badgeTone: 'blue' },
      { path: 'stock', label: 'Stock & expiry', title: 'Stock & expiry reports', question: 'Stock, batches and expiry', badge: 5, badgeTone: 'blue' },
      { path: 'stockists', label: 'Stockists', title: 'Stockist reports', question: 'Statements and secondary', badge: 3, badgeTone: 'blue' },
      { path: 'field', label: 'Field force', title: 'Field force reports', question: 'Visits, coverage and targets', badge: 4, badgeTone: 'blue' },
      { path: 'doctors', label: 'Doctors', title: 'Doctor reports', question: 'Doctor-wise sales and coverage', badge: 3, badgeTone: 'blue' },
      { path: 'accounts', label: 'Accounts & GST', title: 'Accounts & GST reports', question: 'Ageing, receipts and GST', badge: 4, badgeTone: 'blue' },
      { path: 'scheduled', label: 'Scheduled reports', title: 'Scheduled reports', question: 'Reports that arrive on their own', divider: true },
      { path: 'builder', label: 'Custom report builder', title: 'Custom report builder', question: 'Pick the rows, columns and filters' },
    ],
  },
  {
    id: 'insights', rail: 'Insights', title: 'Insights', tagline: 'What should I do next?', base: '/insights', color: '#6B46C1',
    items: [
      { path: '', label: 'Smart suggestions', title: 'What should I do next?', question: 'Rule-based suggestions from your own data' },
      { path: 'reorder', label: 'Reorder planner', title: 'Reorder planner', question: 'What to order from the manufacturer' },
      { path: 'expiry', label: 'Expiry push plan', title: 'Expiry push plan', question: 'Stock to move before it expires' },
      { path: 'collections', label: 'Collection priorities', title: 'Collection priorities', question: 'Who to call first' },
    ],
  },
  {
    id: 'audit', rail: 'Audit', title: 'Audit', tagline: 'Full history, tamper-proof', base: '/audit', color: '#475569',
    items: [
      { path: '', label: 'Audit log', title: 'Who changed what, and when', question: "Every create, edit, delete and login is recorded and can't be altered" },
      { path: 'changes', label: 'Data changes (before → after)', title: 'Data changes', question: 'Before → after for every edit' },
      { path: 'logins', label: 'Login history', title: 'Login history', question: 'Web and CBO app sign-ins' },
      { path: 'approvals', label: 'Approval history', title: 'Approval history', question: 'Doctors, tour plans and statements' },
      { path: 'exports', label: 'Exports & downloads', title: 'Exports & downloads', question: 'Who took data out, and when' },
    ],
  },
  {
    id: 'settings', rail: 'Settings', title: 'Masters & Settings', tagline: 'Set up the business once', base: '/settings', color: '#475569',
    items: [
      { path: '', label: 'Products & pricing', title: 'Products & pricing', question: 'PTS · PTR · MRP · GST · HSN' },
      { path: 'employees', label: 'Employees & HQs', title: 'Employees & HQs', question: 'MRs, HQs and monthly targets' },
      { path: 'manufacturer', label: 'Manufacturer', title: 'Manufacturer', question: 'Who makes our products' },
      { path: 'users', label: 'Users & roles', title: 'Users & roles', question: 'Who can see and change what' },
      { path: 'company', label: 'Company & invoice settings', title: 'Company & invoice settings', question: 'GSTIN, invoice numbering and terms' },
    ],
  },
];

export const fullPath = (a: Area, it: NavItem) => (it.path.startsWith('/') ? it.path : it.path ? `${a.base}/${it.path}` : a.base);

export function findScreen(pathname: string) {
  for (const a of AREAS) {
    for (const it of a.items) {
      if (it.external) continue;
      if (fullPath(a, it) === pathname) return { area: a, item: it };
    }
  }
  const a = AREAS.find((x) => pathname === x.base || pathname.startsWith(x.base + '/'));
  return a ? { area: a, item: undefined } : undefined;
}

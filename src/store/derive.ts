import { differenceInCalendarDays, parseISO } from 'date-fns';
import { TODAY } from '@/lib/clock';
import type { Batch, DB, Doctor, Invoice, MR, Product, Stockist } from '@/data/types';

export interface Derived {
  product: Map<string, Product>;
  batch: Map<string, Batch>;
  stockist: Map<string, Stockist>;
  mr: Map<string, MR>;
  doctor: Map<string, Doctor>;
  invoice: Map<string, Invoice>;
  partyName: (id: string) => string;
  partyCity: (id: string) => string;
  invoiceOpen: Map<string, number>;
  outstanding: Map<string, number>;
  ageing: Map<string, [number, number, number, number]>;
  hqStock: Map<string, number>;
  hqValue: number;
  mrMonth: Map<string, { primary: number; secondary: number; pct: number }>;
  lastVisit: Map<string, string>;
  stockistUnits: Map<string, number>;
  pendingOrders: number;
  pendingDoctors: number;
}

const cache = new WeakMap<DB, Derived>();
export const ageDays = (iso: string) => differenceInCalendarDays(TODAY, parseISO(iso.slice(0, 10)));
export const daysToExpiry = (iso: string) => differenceInCalendarDays(parseISO(iso), TODAY);

export function derive(db: DB): Derived {
  const hit = cache.get(db);
  if (hit) return hit;
  const product = new Map(db.products.map((x) => [x.id, x]));
  const batch = new Map(db.batches.map((x) => [x.id, x]));
  const stockist = new Map(db.stockists.map((x) => [x.id, x]));
  const mr = new Map(db.mrs.map((x) => [x.id, x]));
  const doctor = new Map(db.doctors.map((x) => [x.id, x]));
  const invoice = new Map(db.invoices.map((x) => [x.id, x]));

  const invoiceOpen = new Map<string, number>();
  for (const iv of db.invoices) if (iv.status === 'open') invoiceOpen.set(iv.id, iv.total);
  for (const r of db.receipts) for (const a of r.allocations) invoiceOpen.set(a.invoiceId, (invoiceOpen.get(a.invoiceId) ?? 0) - a.amount);
  for (const n of db.notes) if (n.linked && invoiceOpen.has(n.linked)) invoiceOpen.set(n.linked, invoiceOpen.get(n.linked)! + (n.kind === 'credit' ? -n.amount : n.amount));

  const outstanding = new Map<string, number>();
  const ageing = new Map<string, [number, number, number, number]>();
  for (const iv of db.invoices) {
    const open = invoiceOpen.get(iv.id) ?? 0;
    outstanding.set(iv.partyId, (outstanding.get(iv.partyId) ?? 0) + open);
    if (open <= 0.5) continue;
    const a = ageDays(iv.date);
    const b = ageing.get(iv.partyId) ?? [0, 0, 0, 0];
    b[a <= 30 ? 0 : a <= 60 ? 1 : a <= 90 ? 2 : 3] += open;
    ageing.set(iv.partyId, b);
  }

  const hqStock = new Map<string, number>();
  let hqValue = 0;
  for (const b of db.batches) {
    hqStock.set(b.productId, (hqStock.get(b.productId) ?? 0) + b.hqQty);
    hqValue += b.hqQty * (product.get(b.productId)?.pts ?? 0);
  }

  const mrMonth = new Map<string, { primary: number; secondary: number; pct: number }>();
  for (const m of db.mrs) mrMonth.set(m.id, { primary: 0, secondary: 0, pct: 0 });
  for (const iv of db.invoices) if (iv.status === 'open' && iv.date >= '2026-12-01') mrMonth.get(iv.mrId)!.primary += iv.total;
  for (const s of db.secondary) if (s.date >= '2026-12-01') mrMonth.get(s.mrId)!.secondary += s.value;
  for (const m of db.mrs) {
    const x = mrMonth.get(m.id)!;
    x.pct = m.target ? (x.primary / m.target) * 100 : 0;
  }

  const lastVisit = new Map<string, string>();
  for (const v of db.visits) if ((lastVisit.get(v.doctorId) ?? '') < v.date) lastVisit.set(v.doctorId, v.date);

  const stockistUnits = new Map<string, number>();
  for (const [sid, m] of Object.entries(db.stockistStock)) stockistUnits.set(sid, Object.values(m).reduce((a, b) => a + b, 0));

  const out: Derived = {
    product, batch, stockist, mr, doctor, invoice,
    partyName: (id) => stockist.get(id)?.name ?? doctor.get(id)?.name ?? id,
    partyCity: (id) => stockist.get(id)?.city ?? doctor.get(id)?.hq ?? '',
    invoiceOpen, outstanding, ageing, hqStock, hqValue, mrMonth, lastVisit, stockistUnits,
    pendingOrders: db.orders.filter((o) => o.status === 'pending').length,
    pendingDoctors: db.doctors.filter((x) => x.status === 'pending').length,
  };
  cache.set(db, out);
  return out;
}

/** Month-end statement maths for one stockist and month (yyyy-MM). Units and value at PTS. */
export function statementFor(db: DB, stockistId: string, month: string) {
  const start = `${month}-01`;
  const [y, m] = month.split('-').map(Number) as [number, number];
  const next = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`;
  const rows = new Map<string, { opening: number; received: number; sold: number; returned: number }>();
  const row = (pid: string) => rows.get(pid) ?? rows.set(pid, { opening: 0, received: 0, sold: 0, returned: 0 }).get(pid)!;
  for (const iv of db.invoices) {
    if (iv.partyId !== stockistId || iv.status !== 'open') continue;
    const d = iv.date.slice(0, 10);
    if (d >= next) continue;
    for (const it of iv.items) {
      const r = row(it.productId);
      if (d < start) r.opening += it.qty;
      else r.received += it.qty;
    }
  }
  for (const s of db.secondary) {
    if (s.stockistId !== stockistId) continue;
    const d = s.date.slice(0, 10);
    if (d >= next) continue;
    for (const it of s.items) {
      const r = row(it.productId);
      if (d < start) r.opening -= it.qty;
      else r.sold += it.qty;
    }
  }
  for (const rt of db.returns) {
    if (rt.partyId !== stockistId) continue;
    const d = rt.date.slice(0, 10);
    if (d >= next) continue;
    for (const it of rt.items) {
      const r = row(it.productId);
      if (d < start) r.opening -= it.qty;
      else r.returned += it.qty;
    }
  }
  const lines = [...rows.entries()]
    .map(([productId, r]) => ({ productId, ...r, closing: r.opening + r.received - r.sold - r.returned }))
    .filter((r) => r.opening || r.received || r.sold || r.returned)
    .sort((a, b) => b.received + b.opening - (a.received + a.opening));
  const tot = lines.reduce((a, r) => ({ opening: a.opening + r.opening, received: a.received + r.received, sold: a.sold + r.sold, returned: a.returned + r.returned, closing: a.closing + r.closing }), { opening: 0, received: 0, sold: 0, returned: 0, closing: 0 });
  return { lines, tot };
}

/** Units the stockist itself reports selling (from their month-end sheet) – differs slightly from MR-logged sales. */
export function reportedSold(stockistId: string, month: string, logged: number) {
  let h = 0;
  for (const ch of stockistId + month) h = (h * 31 + ch.charCodeAt(0)) % 997;
  const f = h % 5 === 0 ? 0 : 0.02 + (h % 7) / 100;
  return Math.round(logged * (1 + f));
}

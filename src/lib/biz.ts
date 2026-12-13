import type { DB, Invoice, LineItem, Product } from '@/data/types';
import type { Derived } from '@/store/derive';
import { ageDays } from '@/store/derive';
import type { Tone } from '@/components/ui';

export const lineTaxable = (it: { qty: number; rate: number; disc: number }) => it.qty * it.rate * (1 - it.disc / 100);
export const lineGross = (it: LineItem, p?: Product) => lineTaxable(it) * (1 + (p?.gst ?? 12) / 100);

export function invoiceStatus(iv: Invoice, D: Derived): { label: string; tone: Tone } {
  const open = D.invoiceOpen.get(iv.id) ?? 0;
  if (iv.status === 'cancelled') return { label: 'Cancelled', tone: 'slate' };
  if (open <= 0.5) return { label: 'Paid', tone: 'green' };
  const age = ageDays(iv.date);
  if (open < iv.total - 0.5) return { label: 'Part paid', tone: 'blue' };
  if (age > 90) return { label: '90+ days', tone: 'red' };
  if (age > 30) return { label: 'Overdue', tone: 'amber' };
  return { label: 'Due', tone: 'teal' };
}

export const mrName = (D: Derived, id: string) => D.mr.get(id)?.name ?? '—';
export const pName = (D: Derived, id: string) => D.product.get(id)?.name ?? id;

/** Value at PTS of a product×units map. */
export const unitsValue = (D: Derived, m: Record<string, number>) => Object.entries(m).reduce((a, [pid, q]) => a + q * (D.product.get(pid)?.pts ?? 0), 0);

export function productSales(db: DB, D: Derived, from: string, to: string) {
  const m = new Map<string, { units: number; value: number }>();
  for (const iv of db.invoices) {
    const d = iv.date.slice(0, 10);
    if (iv.status !== 'open' || d < from || d > to) continue;
    for (const it of iv.items) {
      const x = m.get(it.productId) ?? { units: 0, value: 0 };
      x.units += it.qty;
      x.value += lineGross(it, D.product.get(it.productId));
      m.set(it.productId, x);
    }
  }
  return m;
}

export const HQ_OPTS = ['Lucknow', 'Kanpur', 'Varanasi', 'Prayagraj', 'Gorakhpur'].map((h) => ({ value: h, label: h }));

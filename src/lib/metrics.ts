import type { DB } from '@/data/types';
import { inRange, type Range, type Bucket } from './range';

export function periodMetrics(db: DB, from: string, to: string) {
  const inv = db.invoices.filter((i) => i.status === 'open' && inRange(i.date, from, to));
  const rc = db.receipts.filter((r) => inRange(r.date, from, to));
  const vs = db.visits.filter((v) => inRange(v.date, from, to));
  return {
    sales: inv.reduce((a, i) => a + i.total, 0),
    bills: inv.length,
    parties: new Set(inv.map((i) => i.partyId)).size,
    collections: rc.reduce((a, r) => a + r.amount, 0),
    visits: vs.length,
    units: inv.reduce((a, i) => a + i.items.reduce((s, x) => s + x.qty, 0), 0),
    inv,
  };
}

export function bucketSeries<T>(rows: T[], dateOf: (r: T) => string, valueOf: (r: T) => number, buckets: Bucket[]) {
  return buckets.map((b) => ({ label: b.label, from: b.from, to: b.to, value: rows.filter((r) => inRange(dateOf(r), b.from, b.to)).reduce((a, r) => a + valueOf(r), 0) }));
}

export const rangeRows = <T,>(rows: T[], dateOf: (r: T) => string, r: Range) => rows.filter((x) => inRange(dateOf(x), r.from, r.to));
export const prevRows = <T,>(rows: T[], dateOf: (r: T) => string, r: Range) => rows.filter((x) => inRange(dateOf(x), r.prevFrom, r.prevTo));

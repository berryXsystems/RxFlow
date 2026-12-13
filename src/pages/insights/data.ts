import type { DB } from '@/data/types';
import type { Derived } from '@/store/derive';
import { ageDays, daysToExpiry } from '@/store/derive';
import { inRange } from '@/lib/range';

export function reorderPlan(db: DB, D: Derived) {
  const sold = new Map<string, number>();
  db.invoices.filter((i) => i.status === 'open' && inRange(i.date, '2026-11-14', '2026-12-13')).forEach((i) => i.items.forEach((it) => sold.set(it.productId, (sold.get(it.productId) ?? 0) + it.qty)));
  const lead = db.manufacturer.leadDays;
  return db.products.filter((p) => p.active).map((p) => {
    const stock = D.hqStock.get(p.id) ?? 0;
    const daily = (sold.get(p.id) ?? 0) / 30;
    const cover = daily ? stock / daily : 999;
    const need = Math.max(0, daily * (lead + 30) + p.reorderLevel - stock);
    const suggest = Math.ceil(need / 50) * 50;
    const urgency = stock < p.reorderLevel ? 'Order now' : cover < lead + 14 ? 'Order this week' : 'Healthy';
    return { p, stock, daily, cover, suggest, urgency };
  }).sort((a, b) => a.cover - b.cover);
}

export function expiryPlan(db: DB, D: Derived) {
  const since = '2026-10-14';
  return db.batches.filter((b) => b.hqQty > 0 && daysToExpiry(b.expiry) <= 150).sort((a, b) => a.expiry.localeCompare(b.expiry)).map((b) => {
    const buyers = new Map<string, number>();
    db.invoices.filter((i) => i.partyType === 'stockist' && i.date >= since).forEach((i) => i.items.forEach((it) => { if (it.productId === b.productId) buyers.set(i.partyId, (buyers.get(i.partyId) ?? 0) + it.qty); }));
    const best = [...buyers.entries()].sort((x, y) => y[1] - x[1])[0];
    const days = daysToExpiry(b.expiry);
    return { b, p: D.product.get(b.productId)!, days, value: b.hqQty * (D.product.get(b.productId)?.pts ?? 0), best: best?.[0], bestQty: best?.[1] ?? 0, disc: days <= 60 ? 10 : days <= 90 ? 5 : 3 };
  });
}

export function collectionPlan(db: DB, D: Derived) {
  return [...D.ageing.entries()].map(([id, a]) => {
    const total = a[0] + a[1] + a[2] + a[3];
    const lastR = db.receipts.filter((r) => r.partyId === id).slice(-1)[0];
    const score = a[3] * 4 + a[2] * 2 + a[1];
    const oldest = db.invoices.filter((i) => i.partyId === id && (D.invoiceOpen.get(i.id) ?? 0) > 0.5)[0];
    return { id, a, total, score, lastR, oldestDays: oldest ? ageDays(oldest.date) : 0 };
  }).filter((x) => x.score > 0.5).sort((a, b) => b.score - a.score);
}

export function notVisited(db: DB, D: Derived) {
  return db.doctors.filter((d) => d.status === 'approved' && (!D.lastVisit.get(d.id) || ageDays(D.lastVisit.get(d.id)!) > 30));
}

export function growing(db: DB, D: Derived) {
  const sum = (from: string, to: string) => { const m = new Map<string, number>(); db.invoices.filter((i) => i.status === 'open' && inRange(i.date, from, to)).forEach((i) => i.items.forEach((it) => m.set(it.productId, (m.get(it.productId) ?? 0) + it.qty))); return m; };
  const cur = sum('2026-11-14', '2026-12-13');
  const prev = sum('2026-10-15', '2026-11-13');
  return db.products.map((p) => ({ p, cur: cur.get(p.id) ?? 0, prev: prev.get(p.id) ?? 0 })).filter((x) => x.prev > 40).map((x) => ({ ...x, g: (x.cur - x.prev) / x.prev, stock: D.hqStock.get(x.p.id) ?? 0 })).sort((a, b) => b.g - a.g);
}

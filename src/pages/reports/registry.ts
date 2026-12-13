import { format, parseISO } from 'date-fns';
import type { DB } from '@/data/types';
import type { Derived } from '@/store/derive';
import { ageDays, daysToExpiry, statementFor } from '@/store/derive';
import { inRange } from '@/lib/range';
import { rupee, fdate, fexp } from '@/lib/format';

export type Cat = 'Sales' | 'Stock' | 'Stockists' | 'Field' | 'Doctors' | 'Accounts';
export interface RCol { header: string; value: (r: Row) => string | number; align?: 'right'; money?: boolean; pct?: boolean }
export type Row = Record<string, string | number>;
export interface Report { id: string; cat: Cat; name: string; desc: string; build: (db: DB, D: Derived, from: string, to: string) => { cols: RCol[]; rows: Row[] } }

const m = (header: string, key: string): RCol => ({ header, value: (r) => r[key] ?? 0, align: 'right', money: true });
const n = (header: string, key: string): RCol => ({ header, value: (r) => r[key] ?? 0, align: 'right' });
const t = (header: string, key: string): RCol => ({ header, value: (r) => r[key] ?? '' });
const r2 = (x: number) => Math.round(x);

function group<T>(xs: T[], key: (x: T) => string, acc: (row: Row, x: T) => void, init: (k: string) => Row) {
  const mp = new Map<string, Row>();
  for (const x of xs) { const k = key(x); if (!mp.has(k)) mp.set(k, init(k)); acc(mp.get(k)!, x); }
  return [...mp.values()];
}
const add = (row: Row, k: string, v: number) => { row[k] = ((row[k] as number) ?? 0) + v; };
const inv = (db: DB, from: string, to: string) => db.invoices.filter((i) => i.status === 'open' && inRange(i.date, from, to));
const sorted = (rows: Row[], k: string) => rows.sort((a, b) => (b[k] as number) - (a[k] as number)).map((r) => { Object.keys(r).forEach((x) => typeof r[x] === 'number' && (r[x] = r2(r[x] as number))); return r; });

export const REPORTS: Report[] = [
  // ---------- Sales (9)
  { id: 'mr-sales', cat: 'Sales', name: 'MR-wise sales', desc: 'Sales credited to each MR vs target', build: (db, D, from, to) => {
    const days = Math.round((parseISO(to).getTime() - parseISO(from).getTime()) / 864e5) + 1;
    const rows = db.mrs.map((x) => { const since = x.joined > from ? x.joined : from; const d = Math.min(days, Math.round((parseISO(to).getTime() - parseISO(since).getTime()) / 864e5) + 1); return { mr: x.name, hq: x.hq, sales: inv(db, from, to).filter((i) => i.mrId === x.id).reduce((a, i) => a + i.total, 0), target: Math.round((x.target * Math.max(1, d)) / 30 / 1000) * 1000 } as Row; });
    rows.forEach((r) => (r.pct = r.target ? Math.round(((r.sales as number) / (r.target as number)) * 100) : 0)); void D;
    return { cols: [t('MR', 'mr'), t('HQ', 'hq'), m('Sales (incl. GST)', 'sales'), m('Target (for period)', 'target'), { header: 'Achieved', value: (r) => r.pct!, align: 'right', pct: true }], rows: sorted(rows, 'sales') };
  } },
  { id: 'product-sales', cat: 'Sales', name: 'Product-wise sales', desc: 'Units and value by product', build: (db, D, from, to) => {
    const rows = group(inv(db, from, to).flatMap((i) => i.items), (it) => it.productId, (r, it) => { add(r, 'units', it.qty); add(r, 'value', it.qty * it.rate * (1 - it.disc / 100) * (1 + (D.product.get(it.productId)?.gst ?? 12) / 100)); }, (k) => ({ product: D.product.get(k)?.name ?? k, cat: D.product.get(k)?.category ?? '' }));
    return { cols: [t('Product', 'product'), t('Category', 'cat'), n('Units', 'units'), m('Value (incl. GST)', 'value')], rows: sorted(rows, 'value') };
  } },
  { id: 'hq-sales', cat: 'Sales', name: 'HQ-wise sales', desc: 'Sales by headquarter', build: (db, D, from, to) => {
    const rows = group(inv(db, from, to), (i) => D.partyCity(i.partyId), (r, i) => { add(r, 'bills', 1); add(r, 'value', i.total); }, (k) => ({ hq: k }));
    return { cols: [t('HQ', 'hq'), n('Bills', 'bills'), m('Sales (incl. GST)', 'value')], rows: sorted(rows, 'value') };
  } },
  { id: 'stockist-sales', cat: 'Sales', name: 'Stockist-wise sales', desc: 'Primary sales to each stockist', build: (db, D, from, to) => {
    const rows = group(inv(db, from, to).filter((i) => i.partyType === 'stockist'), (i) => i.partyId, (r, i) => { add(r, 'bills', 1); add(r, 'value', i.total); }, (k) => ({ stockist: D.partyName(k), hq: D.partyCity(k) }));
    return { cols: [t('Stockist', 'stockist'), t('HQ', 'hq'), n('Bills', 'bills'), m('Sales (incl. GST)', 'value')], rows: sorted(rows, 'value') };
  } },
  { id: 'daily-sales', cat: 'Sales', name: 'Day-wise sales', desc: 'Bills and value for every day', build: (db, _D, from, to) => {
    const rows = group(inv(db, from, to), (i) => i.date.slice(0, 10), (r, i) => { add(r, 'bills', 1); add(r, 'value', i.total); }, (k) => ({ day: fdate(k), k }));
    return { cols: [t('Date', 'day'), n('Bills', 'bills'), m('Sales (incl. GST)', 'value')], rows: rows.sort((a, b) => String(b.k).localeCompare(String(a.k))).map((r) => ({ ...r, value: r2(r.value as number) })) };
  } },
  { id: 'primary-secondary', cat: 'Sales', name: 'Primary vs secondary', desc: 'Bills to stockists vs what they sold on', build: (db, D, from, to) => {
    const rows = db.stockists.map((s) => ({ stockist: s.name, primary: inv(db, from, to).filter((i) => i.partyId === s.id).reduce((a, i) => a + i.total, 0), secondary: db.secondary.filter((x) => x.stockistId === s.id && inRange(x.date, from, to)).reduce((a, x) => a + x.value, 0) } as Row)); void D;
    return { cols: [t('Stockist', 'stockist'), m('Primary', 'primary'), m('Secondary', 'secondary')], rows: sorted(rows, 'primary') };
  } },
  { id: 'invoice-register', cat: 'Sales', name: 'Invoice register', desc: 'Every bill with GST split', build: (db, D, from, to) => ({
    cols: [t('Invoice', 'no'), t('Date', 'date'), t('Party', 'party'), m('Taxable', 'taxable'), m('CGST', 'cgst'), m('SGST', 'sgst'), m('IGST', 'igst'), m('Total', 'total')],
    rows: inv(db, from, to).slice().reverse().map((i) => ({ no: i.no, date: fdate(i.date), party: D.partyName(i.partyId), taxable: r2(i.taxable), cgst: r2(i.cgst), sgst: r2(i.sgst), igst: r2(i.igst), total: r2(i.total) })),
  }) },
  { id: 'returns', cat: 'Sales', name: 'Sales returns', desc: 'Returns by reason and party', build: (db, D, from, to) => ({
    cols: [t('Return', 'no'), t('Date', 'date'), t('Party', 'party'), t('Reason', 'reason'), m('Credit note', 'amt')],
    rows: db.returns.filter((x) => inRange(x.date, from, to)).map((x) => ({ no: x.no, date: fdate(x.date), party: D.partyName(x.partyId), reason: x.reason, amt: r2(x.amount) })),
  }) },
  { id: 'month-sales', cat: 'Sales', name: 'Month-wise sales', desc: 'Sales and bills by month since launch', build: (db) => {
    const rows = group(db.invoices.filter((i) => i.status === 'open'), (i) => i.date.slice(0, 7), (r, i) => { add(r, 'bills', 1); add(r, 'value', i.total); }, (k) => ({ month: format(parseISO(`${k}-01`), 'MMM yyyy'), k }));
    return { cols: [t('Month', 'month'), n('Bills', 'bills'), m('Sales (incl. GST)', 'value')], rows: rows.sort((a, b) => String(a.k).localeCompare(String(b.k))).map((r) => ({ ...r, value: r2(r.value as number) })) };
  } },
  // ---------- Stock (5)
  { id: 'expiry', cat: 'Stock', name: 'Stock & expiry', desc: 'Stock by batch with days to expiry', build: (db, D) => ({
    cols: [t('Product', 'p'), t('Batch', 'b'), t('Expiry', 'e'), n('Days left', 'd'), n('Units at HQ', 'q'), m('Value (PTS)', 'v')],
    rows: db.batches.filter((b) => b.hqQty > 0).sort((a, b) => a.expiry.localeCompare(b.expiry)).map((b) => ({ p: D.product.get(b.productId)?.name ?? '', b: b.batchNo, e: fexp(b.expiry), d: daysToExpiry(b.expiry), q: b.hqQty, v: r2(b.hqQty * (D.product.get(b.productId)?.pts ?? 0)) })),
  }) },
  { id: 'stock-summary', cat: 'Stock', name: 'Stock summary', desc: 'HQ units and value by product', build: (db, D) => ({
    cols: [t('Product', 'p'), n('Units at HQ', 'q'), n('Reorder level', 'rl'), m('Value (PTS)', 'v')],
    rows: db.products.map((p) => ({ p: p.name, q: D.hqStock.get(p.id) ?? 0, rl: p.reorderLevel, v: r2((D.hqStock.get(p.id) ?? 0) * p.pts) })).sort((a, b) => b.v - a.v),
  }) },
  { id: 'near-expiry', cat: 'Stock', name: 'Near-expiry (90 days)', desc: 'Batches to push before they expire', build: (db, D) => ({
    cols: [t('Product', 'p'), t('Batch', 'b'), t('Expiry', 'e'), n('Days left', 'd'), n('Units', 'q'), m('At risk (PTS)', 'v')],
    rows: db.batches.filter((b) => b.hqQty > 0 && daysToExpiry(b.expiry) <= 90).sort((a, b) => a.expiry.localeCompare(b.expiry)).map((b) => ({ p: D.product.get(b.productId)?.name ?? '', b: b.batchNo, e: fexp(b.expiry), d: daysToExpiry(b.expiry), q: b.hqQty, v: r2(b.hqQty * (D.product.get(b.productId)?.pts ?? 0)) })),
  }) },
  { id: 'grn-register', cat: 'Stock', name: 'Purchase (GRN) register', desc: 'Stock received from the manufacturer', build: (db, _D, from, to) => ({
    cols: [t('GRN', 'no'), t('Date', 'date'), t('Supplier invoice', 'si'), n('Units', 'u'), m('Value', 'v')],
    rows: db.grns.filter((g) => inRange(g.date, from, to)).map((g) => ({ no: g.no, date: fdate(g.date), si: g.supplierInvoice, u: g.items.reduce((a, x) => a + x.qty, 0), v: r2(g.value) })),
  }) },
  { id: 'adjustments', cat: 'Stock', name: 'Stock adjustments', desc: 'Breakage, counts and samples', build: (db, D, from, to) => ({
    cols: [t('No', 'no'), t('Date', 'date'), t('Batch', 'b'), t('Reason', 'r'), n('Units', 'q'), t('By', 'by')],
    rows: db.adjustments.filter((a) => inRange(a.date, from, to)).map((a) => ({ no: a.no, date: fdate(a.date), b: D.batch.get(a.batchId)?.batchNo ?? '', r: a.reason, q: a.qty, by: a.by })),
  }) },
  // ---------- Stockists (3)
  { id: 'statement', cat: 'Stockists', name: 'Stockist statement', desc: 'Opening, received, sold, closing', build: (db) => ({
    cols: [t('Stockist', 's'), n('Opening', 'o'), n('Received', 'r'), n('Sold', 'x'), n('Closing', 'c')],
    rows: db.stockists.map((s) => { const st = statementFor(db, s.id, '2026-11').tot; return { s: s.name, o: st.opening, r: st.received, x: st.sold + st.returned, c: st.closing }; }),
  }) },
  { id: 'stockist-stock', cat: 'Stockists', name: 'Stock at stockists', desc: 'Units on hand at each stockist', build: (db, D) => ({
    cols: [t('Stockist', 's'), t('HQ', 'h'), n('Units', 'u')],
    rows: db.stockists.map((s) => ({ s: s.name, h: s.city, u: D.stockistUnits.get(s.id) ?? 0 })).sort((a, b) => b.u - a.u),
  }) },
  { id: 'secondary', cat: 'Stockists', name: 'Secondary sales', desc: 'Stockist → doctor sales logged by MRs', build: (db, D, from, to) => {
    const rows = group(db.secondary.filter((s) => inRange(s.date, from, to)), (s) => s.stockistId, (r, s) => { add(r, 'units', s.units); add(r, 'value', s.value); add(r, 'n', 1); }, (k) => ({ s: D.partyName(k) }));
    return { cols: [t('Stockist', 's'), n('Entries', 'n'), n('Units', 'units'), m('Value (PTR)', 'value')], rows: sorted(rows, 'value') };
  } },
  // ---------- Field (4)
  { id: 'dcr', cat: 'Field', name: 'DCR summary', desc: 'Visits by MR and outcome', build: (db, D, from, to) => {
    const rows = group(db.visits.filter((v) => inRange(v.date, from, to)), (v) => v.mrId, (r, v) => { add(r, 'total', 1); add(r, v.outcome, 1); }, (k) => ({ mr: D.mr.get(k)?.name ?? k, sale: 0, nosale: 0, gift: 0, visit: 0 }));
    return { cols: [t('MR', 'mr'), n('Visits', 'total'), n('Sale', 'sale'), n('Visit only', 'visit'), n('Gift', 'gift'), n('No sale', 'nosale')], rows: sorted(rows, 'total') };
  } },
  { id: 'targets', cat: 'Field', name: 'Target vs achievement', desc: 'December month to date', build: (db, D) => ({
    cols: [t('MR', 'mr'), m('Target', 't'), m('Primary', 'p'), { header: 'Achieved', value: (r) => r.pct!, align: 'right', pct: true }, m('Secondary', 's')],
    rows: db.mrs.map((x) => { const mm = D.mrMonth.get(x.id)!; return { mr: x.name, t: x.target, p: r2(mm.primary), pct: Math.round(mm.pct), s: r2(mm.secondary) }; }).sort((a, b) => b.pct - a.pct),
  }) },
  { id: 'tour-adherence', cat: 'Field', name: 'Tour plan adherence', desc: 'Planned vs visited doctors', build: (db, D, from, to) => {
    const rows = group(db.tours.filter((x) => inRange(x.date, from, to) && x.date <= '2026-12-13'), (x) => x.mrId, (r, x) => { add(r, 'planned', x.doctorIds.length); add(r, 'met', x.doctorIds.filter((id) => db.visits.some((v) => v.doctorId === id && v.date.startsWith(x.date))).length); }, (k) => ({ mr: D.mr.get(k)?.name ?? k }));
    rows.forEach((r) => (r.pct = r.planned ? Math.round(((r.met as number) / (r.planned as number)) * 100) : 0));
    return { cols: [t('MR', 'mr'), n('Planned', 'planned'), n('Visited', 'met'), { header: 'Adherence', value: (r) => r.pct!, align: 'right', pct: true }], rows: sorted(rows, 'pct') };
  } },
  { id: 'gifts', cat: 'Field', name: 'Gifts given', desc: 'Gift visits with photo proof', build: (db, D, from, to) => ({
    cols: [t('Date', 'd'), t('MR', 'mr'), t('Doctor', 'doc'), t('Gift', 'g'), t('Photo', 'p')],
    rows: db.visits.filter((v) => v.outcome === 'gift' && inRange(v.date, from, to)).slice().reverse().map((v) => ({ d: fdate(v.date), mr: D.mr.get(v.mrId)?.name ?? '', doc: D.doctor.get(v.doctorId)?.name ?? '', g: v.gift ?? '', p: v.photo ? 'Yes' : 'No' })),
  }) },
  // ---------- Doctors (3)
  { id: 'doctor-sales', cat: 'Doctors', name: 'Doctor-wise sales', desc: 'Via stockist and direct from HQ', build: (db, D, from, to) => {
    const rows = group([...db.secondary.filter((s) => inRange(s.date, from, to)).map((s) => ({ id: s.doctorId, via: s.value, dir: 0 })), ...inv(db, from, to).filter((i) => i.partyType === 'doctor').map((i) => ({ id: i.partyId, via: 0, dir: i.total }))], (x) => x.id, (r, x) => { add(r, 'via', x.via); add(r, 'dir', x.dir); add(r, 'tot', x.via + x.dir); }, (k) => ({ doc: D.doctor.get(k)?.name ?? k, sp: D.doctor.get(k)?.speciality ?? '', mr: D.mr.get(D.doctor.get(k)?.mrId ?? '')?.name ?? '' }));
    return { cols: [t('Doctor', 'doc'), t('Speciality', 'sp'), t('MR', 'mr'), m('Via stockist', 'via'), m('Direct', 'dir'), m('Total', 'tot')], rows: sorted(rows, 'tot') };
  } },
  { id: 'coverage', cat: 'Doctors', name: 'Doctor coverage', desc: 'Last visit and visits this period', build: (db, D, from, to) => ({
    cols: [t('Doctor', 'doc'), t('Class', 'c'), t('MR', 'mr'), n('Visits', 'v'), t('Last visit', 'lv')],
    rows: db.doctors.filter((d) => d.status === 'approved').map((d) => ({ doc: d.name, c: d.cls, mr: D.mr.get(d.mrId)?.name ?? '', v: db.visits.filter((v) => v.doctorId === d.id && inRange(v.date, from, to)).length, lv: D.lastVisit.get(d.id) ? fdate(D.lastVisit.get(d.id)!) : 'Never' })).sort((a, b) => a.v - b.v),
  }) },
  { id: 'new-doctors', cat: 'Doctors', name: 'New doctors added', desc: 'Added in CBO and their approval status', build: (db, _D, from, to) => ({
    cols: [t('Doctor', 'doc'), t('Speciality', 'sp'), t('Added by', 'by'), t('Added on', 'on'), t('Status', 's')],
    rows: db.doctors.filter((d) => inRange(d.addedOn, from, to)).map((d) => ({ doc: d.name, sp: d.speciality, by: d.addedBy, on: fdate(d.addedOn), s: d.status })),
  }) },
  // ---------- Accounts (4)
  { id: 'ageing', cat: 'Accounts', name: 'Outstanding ageing', desc: '0–30, 30–60, 60–90, 90+ days by party', build: (_db, D) => ({
    cols: [t('Party', 'p'), m('0–30', 'a'), m('31–60', 'b'), m('61–90', 'c'), m('90+', 'd'), m('Total', 't')],
    rows: [...D.ageing.entries()].map(([id, a]) => ({ p: D.partyName(id), a: r2(a[0]), b: r2(a[1]), c: r2(a[2]), d: r2(a[3]), t: r2(a[0] + a[1] + a[2] + a[3]) })).filter((x) => x.t > 0).sort((a, b) => b.t - a.t),
  }) },
  { id: 'receipts', cat: 'Accounts', name: 'Collections register', desc: 'Receipts by mode and party', build: (db, D, from, to) => ({
    cols: [t('Receipt', 'no'), t('Date', 'd'), t('Party', 'p'), t('Mode', 'm'), t('Reference', 'r'), m('Amount', 'a')],
    rows: db.receipts.filter((x) => inRange(x.date, from, to)).slice().reverse().map((x) => ({ no: x.no, d: fdate(x.date), p: D.partyName(x.partyId), m: x.mode, r: x.ref, a: r2(x.amount) })),
  }) },
  { id: 'gst', cat: 'Accounts', name: 'GST export for CA', desc: 'GSTR-1 ready Excel for your CA', build: (db, D, from, to) => ({
    cols: [t('GSTIN', 'g'), t('Party', 'p'), t('Invoice', 'no'), t('Date', 'd'), m('Taxable', 'tx'), m('CGST', 'c'), m('SGST', 's'), m('IGST', 'i'), m('Total', 'tot')],
    rows: inv(db, from, to).map((i) => ({ g: D.stockist.get(i.partyId)?.gstin ?? 'URP', p: D.partyName(i.partyId), no: i.no, d: fdate(i.date), tx: r2(i.taxable), c: r2(i.cgst), s: r2(i.sgst), i: r2(i.igst), tot: r2(i.total) })),
  }) },
  { id: 'overdue', cat: 'Accounts', name: 'Overdue bills', desc: 'Open bills past 30-day terms', build: (db, D) => ({
    cols: [t('Invoice', 'no'), t('Party', 'p'), t('Bill date', 'd'), n('Days', 'age'), m('Open amount', 'o')],
    rows: db.invoices.filter((i) => (D.invoiceOpen.get(i.id) ?? 0) > 0.5 && ageDays(i.date) > 30).map((i) => ({ no: i.no, p: D.partyName(i.partyId), d: fdate(i.date), age: ageDays(i.date), o: r2(D.invoiceOpen.get(i.id)!) })).sort((a, b) => b.age - a.age),
  }) },
];

export const REPORT = new Map(REPORTS.map((r) => [r.id, r]));
export const fmtCell = (c: RCol, r: Row) => { const v = c.value(r); return c.money ? rupee(v as number) : c.pct ? `${v}%` : typeof v === 'number' ? v.toLocaleString('en-IN') : v; };

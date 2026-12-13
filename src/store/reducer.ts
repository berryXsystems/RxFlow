import { addDays, format, parseISO } from 'date-fns';
import type {
  AuditEntry, Batch, DB, Doctor, LineItem, Note, Order, OrderItem, Outcome, PayMode, Product, Receipt, SalesReturn,
  SecondarySale, Visit,
} from '@/data/types';
import { computeTotals } from '@/data/seed';
import { derive } from './derive';
import { round2 } from '@/lib/utils';

export interface Actor { name: string; initials: string; role: string }

export type Action =
  | { type: 'confirmBill'; ts: string; by: Actor; p: { partyType: 'stockist' | 'doctor'; partyId: string; mrId: string; orderIds: string[]; items: LineItem[]; placeOfSupply: string } }
  | { type: 'receipt'; ts: string; by: Actor; p: { partyId: string; amount: number; mode: PayMode; ref: string; bank: string } }
  | { type: 'grn'; ts: string; by: Actor; p: { supplierInvoice: string; items: { productId: string; batchNo: string; mfg: string; expiry: string; qty: number; rate: number }[] } }
  | { type: 'adjust'; ts: string; by: Actor; p: { batchId: string; qty: number; reason: 'Breakage' | 'Expired' | 'Physical count' | 'Sample issue' | 'Return to manufacturer'; note: string } }
  | { type: 'salesReturn'; ts: string; by: Actor; p: { invoiceId: string; items: { batchId: string; qty: number }[]; reason: string; restock: boolean } }
  | { type: 'note'; ts: string; by: Actor; p: { kind: 'credit' | 'debit'; partyId: string; amount: number; reason: string; linked?: string } }
  | { type: 'challan'; ts: string; by: Actor; p: { kind: 'Sample' | 'Delivery'; toType: 'mr' | 'stockist'; toId: string; items: { productId: string; qty: number }[] } }
  | { type: 'eway'; ts: string; by: Actor; p: { invoiceId: string; vehicle: string; distanceKm: number; ewbNo: string } }
  | { type: 'secondarySale'; ts: string; by: Actor; p: { mrId: string; stockistId: string; doctorId: string; items: { productId: string; qty: number; ptr: number; disc: number }[]; offline?: boolean } }
  | { type: 'mrOrder'; ts: string; by: Actor; p: { mrId: string; doctorId: string; items: OrderItem[]; offline?: boolean } }
  | { type: 'visit'; ts: string; by: Actor; p: { mrId: string; doctorId: string; outcome: Outcome; gift?: string; photo?: boolean; note?: string; offline?: boolean } }
  | { type: 'addDoctor'; ts: string; by: Actor; p: { mrId: string; name: string; speciality: string; area: string; phone: string } }
  | { type: 'decideDoctor'; ts: string; by: Actor; p: { doctorId: string; decision: 'approved' | 'rejected' } }
  | { type: 'settleStatement'; ts: string; by: Actor; p: { stockistId: string; month: string } }
  | { type: 'supplierPayment'; ts: string; by: Actor; p: { amount: number; mode: PayMode; ref: string; grnIds: string[] } }
  | { type: 'updateProduct'; ts: string; by: Actor; p: { id: string; patch: Partial<Pick<Product, 'pts' | 'ptr' | 'mrp' | 'gst' | 'reorderLevel' | 'active'>> } }
  | { type: 'updateMR'; ts: string; by: Actor; p: { id: string; target: number } }
  | { type: 'updateCompany'; ts: string; by: Actor; p: Partial<DB['company']> }
  | { type: 'updateManufacturer'; ts: string; by: Actor; p: Partial<DB['manufacturer']> }
  | { type: 'setPerm'; ts: string; by: Actor; p: { roleId: string; area: string; value: 'none' | 'view' | 'edit' } }
  | { type: 'inviteUser'; ts: string; by: Actor; p: { name: string; email: string; role: string } }
  | { type: 'tourPlan'; ts: string; by: Actor; p: { mrId: string; date: string; doctorIds: string[] } }
  | { type: 'approveTour'; ts: string; by: Actor; p: { id: string } }
  | { type: 'schedule'; ts: string; by: Actor; p: { reportId: string; every: string; to: string; format: 'Excel' | 'PDF' } }
  | { type: 'toggleSchedule'; ts: string; by: Actor; p: { id: string } }
  | { type: 'export'; ts: string; by: Actor; p: { what: string; format: string; rows: number; area?: AuditEntry['area'] } }
  | { type: 'login'; ts: string; by: Actor; p: { channel: string } }
  | { type: 'syncOffline'; ts: string; by: Actor; p: { mrId: string } };

export const AUTO: Actor = { name: 'RxFlow (auto)', initials: 'RX', role: 'System' };
const pad = (n: number, w = 4) => String(n).padStart(w, '0');
const ym = (ts: string) => format(parseISO(ts), 'yyMM');
const inr = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;

function audit(db: DB, ts: string, by: Actor, area: AuditEntry['area'], kind: AuditEntry['kind'], action: string, target: string, change: string, before?: string, after?: string) {
  db.audit = [...db.audit, { id: `au${db.audit.length + 1}`, ts, who: by.name, initials: by.initials, role: by.role, area, kind, action, target, change, before, after }];
}

export function apply(prev: DB, a: Action): DB {
  const db: DB = { ...prev, counters: { ...prev.counters } };
  const D = derive(prev);
  const { ts, by } = a;
  switch (a.type) {
    case 'confirmBill': {
      const p = a.p;
      const intra = p.placeOfSupply === 'Uttar Pradesh';
      const items = p.items.filter((x) => x.qty > 0);
      const t = computeTotals(items, intra, prev.products);
      const month = ym(ts);
      const seq = prev.invoices.filter((iv) => iv.no.startsWith(`BL-${month}-`)).length + 1;
      const id = `i${++db.counters.invoice}`;
      const no = `${prev.company.invoicePrefix}-${month}-${pad(seq)}`;
      db.invoices = [...prev.invoices, {
        id, no, date: ts, partyType: p.partyType, partyId: p.partyId, mrId: p.mrId, orderIds: p.orderIds, items, placeOfSupply: p.placeOfSupply, ...t,
        dueDate: format(addDays(parseISO(ts), 30), 'yyyy-MM-dd'), createdBy: by.name, status: 'open',
      }];
      const take = new Map<string, number>();
      items.forEach((it) => take.set(it.batchId, (take.get(it.batchId) ?? 0) + it.qty));
      db.batches = prev.batches.map((b) => (take.has(b.id) ? { ...b, hqQty: b.hqQty - take.get(b.id)! } : b));
      if (p.partyType === 'stockist') {
        const ss = { ...(prev.stockistStock[p.partyId] ?? {}) };
        items.forEach((it) => (ss[it.productId] = (ss[it.productId] ?? 0) + it.qty));
        db.stockistStock = { ...prev.stockistStock, [p.partyId]: ss };
      }
      if (p.orderIds.length) db.orders = prev.orders.map((o) => (p.orderIds.includes(o.id) ? { ...o, status: 'billed' as const, invoiceId: id } : o));
      const units = items.reduce((s, x) => s + x.qty, 0);
      const ordNos = p.orderIds.map((oid) => prev.orders.find((o) => o.id === oid)?.no).filter(Boolean).join(', ');
      audit(db, ts, by, 'Billing', 'change', 'Created invoice', no, `${inr(t.total)} · ${ordNos ? 'from order ' + ordNos : D.partyName(p.partyId)}`);
      audit(db, ts, AUTO, 'Inventory', 'change', 'Stock moved', `${take.size} batch${take.size > 1 ? 'es' : ''}`, p.partyType === 'stockist' ? `HQ −${units} → ${D.partyName(p.partyId).split(' ').slice(0, 2).join(' ')} +${units}` : `HQ −${units} → ${D.partyName(p.partyId)}`);
      audit(db, ts, AUTO, 'Accounts', 'change', 'Outstanding updated', D.partyName(p.partyId), `${inr(D.outstanding.get(p.partyId) ?? 0)} → ${inr((D.outstanding.get(p.partyId) ?? 0) + t.total)}`);
      audit(db, ts, AUTO, 'Field', 'change', 'Credited MR sales', D.mr.get(p.mrId)?.name ?? '', `+${inr(t.total)} · ${no}`);
      if (ordNos) audit(db, ts, AUTO, 'Billing', 'change', 'Order marked billed', ordNos, `→ ${no}`);
      return db;
    }
    case 'receipt': {
      const p = a.p;
      const open = prev.invoices
        .filter((iv) => iv.partyId === p.partyId && (D.invoiceOpen.get(iv.id) ?? 0) > 0.5)
        .sort((x, y) => x.date.localeCompare(y.date));
      let left = p.amount;
      const allocations: Receipt['allocations'] = [];
      for (const iv of open) {
        if (left <= 0) break;
        const amt = Math.min(left, D.invoiceOpen.get(iv.id)!);
        allocations.push({ invoiceId: iv.id, amount: round2(amt) });
        left -= amt;
      }
      const n = ++db.counters.receipt;
      db.receipts = [...prev.receipts, { id: `r${n}`, no: `RC-${ym(ts)}-${pad(n)}`, date: ts, partyId: p.partyId, amount: p.amount, mode: p.mode, ref: p.ref, bank: p.bank, allocations, by: by.name }];
      const before = D.outstanding.get(p.partyId) ?? 0;
      audit(db, ts, by, 'Accounts', 'change', 'Recorded receipt', D.partyName(p.partyId), `${inr(p.amount)} · ${p.mode} · ${p.bank}`);
      audit(db, ts, AUTO, 'Accounts', 'change', 'Outstanding updated', D.partyName(p.partyId), `${inr(before)} → ${inr(before - p.amount)}`, inr(before), inr(before - p.amount));
      return db;
    }
    case 'grn': {
      const n = ++db.counters.grn;
      const id = `g${n}`;
      const newBatches: Batch[] = a.p.items.map((it, i) => ({
        id: `b${prev.batches.length + i + 1}`, productId: it.productId, batchNo: it.batchNo, mfg: it.mfg, expiry: it.expiry, received: ts.slice(0, 10), grnId: id, receivedQty: it.qty, hqQty: it.qty,
      }));
      db.batches = [...prev.batches, ...newBatches];
      const items = a.p.items.map((it, i) => ({ productId: it.productId, batchId: newBatches[i]!.id, qty: it.qty, rate: it.rate }));
      const value = Math.round(items.reduce((s, it) => s + it.qty * it.rate * (1 + (D.product.get(it.productId)?.gst ?? 12) / 100), 0));
      const no = `GRN-${ym(ts)}-${pad(n, 3)}`;
      db.grns = [...prev.grns, { id, no, date: ts, supplierInvoice: a.p.supplierInvoice, items, value }];
      audit(db, ts, by, 'Inventory', 'change', 'Received stock (GRN)', no, `${items.length} batch${items.length > 1 ? 'es' : ''} · ${inr(value)}`);
      for (const it of a.p.items) {
        const before = D.hqStock.get(it.productId) ?? 0;
        audit(db, ts, AUTO, 'Inventory', 'change', 'HQ stock increased', D.product.get(it.productId)!.name, `${before} → ${before + it.qty} units · batch ${it.batchNo}`, String(before), String(before + it.qty));
      }
      return db;
    }
    case 'adjust': {
      const b = D.batch.get(a.p.batchId)!;
      db.batches = prev.batches.map((x) => (x.id === b.id ? { ...x, hqQty: x.hqQty + a.p.qty } : x));
      const n = ++db.counters.misc;
      db.adjustments = [...prev.adjustments, { id: `xa${n}`, no: `ADJ-${ym(ts)}-${pad(prev.adjustments.length + 1, 3)}`, date: ts, batchId: b.id, qty: a.p.qty, reason: a.p.reason, note: a.p.note, by: by.name }];
      audit(db, ts, by, 'Inventory', 'change', 'Stock adjustment', `${D.product.get(b.productId)!.name} · ${b.batchNo}`, `${b.hqQty} → ${b.hqQty + a.p.qty} · ${a.p.reason}`, String(b.hqQty), String(b.hqQty + a.p.qty));
      return db;
    }
    case 'salesReturn': {
      const iv = D.invoice.get(a.p.invoiceId)!;
      const items = a.p.items.filter((x) => x.qty > 0).map((x) => {
        const li = iv.items.find((l) => l.batchId === x.batchId)!;
        return { productId: li.productId, batchId: x.batchId, qty: x.qty, rate: round2(li.rate * (1 - li.disc / 100)) };
      });
      const amount = Math.round(items.reduce((s, it) => s + it.qty * it.rate * (1 + D.product.get(it.productId)!.gst / 100), 0));
      const n = ++db.counters.misc;
      const noteId = `xn${n}`;
      const srNo = `SR-${ym(ts)}-${pad(prev.returns.length + 1, 3)}`;
      const cnNo = `CN-${ym(ts)}-${pad(prev.notes.length + 1, 3)}`;
      const ret: SalesReturn = { id: `xsr${n}`, no: srNo, date: ts, invoiceId: iv.id, partyId: iv.partyId, items, amount, reason: a.p.reason, noteId };
      db.returns = [...prev.returns, ret];
      const note: Note = { id: noteId, no: cnNo, kind: 'credit', date: ts, partyId: iv.partyId, amount, reason: `Sales return · ${a.p.reason}`, linked: iv.id };
      db.notes = [...prev.notes, note];
      if (a.p.restock) {
        const add = new Map(items.map((i) => [i.batchId, i.qty]));
        db.batches = prev.batches.map((b) => (add.has(b.id) ? { ...b, hqQty: b.hqQty + add.get(b.id)! } : b));
      }
      if (iv.partyType === 'stockist') {
        const ss = { ...(prev.stockistStock[iv.partyId] ?? {}) };
        items.forEach((it) => (ss[it.productId] = Math.max(0, (ss[it.productId] ?? 0) - it.qty)));
        db.stockistStock = { ...prev.stockistStock, [iv.partyId]: ss };
      }
      const units = items.reduce((s, x) => s + x.qty, 0);
      audit(db, ts, by, 'Billing', 'change', 'Sales return', srNo, `${inr(amount)} · ${units} units · against ${iv.no}`);
      audit(db, ts, AUTO, 'Accounts', 'change', 'Issued credit note', cnNo, `${inr(amount)} · ${D.partyName(iv.partyId)}`);
      if (a.p.restock) audit(db, ts, AUTO, 'Inventory', 'change', 'Stock returned to HQ', `${items.length} batch${items.length > 1 ? 'es' : ''}`, `+${units} units`);
      return db;
    }
    case 'note': {
      const n = ++db.counters.misc;
      const no = `${a.p.kind === 'credit' ? 'CN' : 'DN'}-${ym(ts)}-${pad(prev.notes.length + 1, 3)}`;
      db.notes = [...prev.notes, { id: `xn${n}`, no, kind: a.p.kind, date: ts, partyId: a.p.partyId, amount: a.p.amount, reason: a.p.reason, linked: a.p.linked }];
      audit(db, ts, by, 'Accounts', 'change', a.p.kind === 'credit' ? 'Issued credit note' : 'Issued debit note', no, `${inr(a.p.amount)} · ${D.partyName(a.p.partyId)} · ${a.p.reason}`);
      return db;
    }
    case 'challan': {
      const n = ++db.counters.misc;
      const no = `${a.p.kind === 'Sample' ? 'SC' : 'DC'}-${ym(ts)}-${pad(prev.challans.length + 1, 3)}`;
      db.challans = [...prev.challans, { id: `xc${n}`, no, date: ts, kind: a.p.kind, toType: a.p.toType, toId: a.p.toId, items: a.p.items, status: 'Issued' }];
      const to = a.p.toType === 'mr' ? D.mr.get(a.p.toId)?.name : D.partyName(a.p.toId);
      audit(db, ts, by, 'Billing', 'change', `Issued ${a.p.kind.toLowerCase()} challan`, no, `${a.p.items.reduce((s, x) => s + x.qty, 0)} units → ${to}`);
      return db;
    }
    case 'eway': {
      const iv = D.invoice.get(a.p.invoiceId)!;
      const n = ++db.counters.misc;
      const valid = format(addDays(parseISO(ts), Math.max(1, Math.ceil(a.p.distanceKm / 200))), 'yyyy-MM-dd');
      db.eways = [...prev.eways, { id: `xe${n}`, ewbNo: a.p.ewbNo, invoiceId: iv.id, date: ts, vehicle: a.p.vehicle, distanceKm: a.p.distanceKm, validTill: valid, status: 'Active' }];
      audit(db, ts, by, 'Billing', 'change', 'Generated e-way bill', a.p.ewbNo, `${iv.no} · ${a.p.vehicle} · ${a.p.distanceKm} km`);
      return db;
    }
    case 'secondarySale': {
      const p = a.p;
      const ss = { ...(prev.stockistStock[p.stockistId] ?? {}) };
      p.items.forEach((it) => (ss[it.productId] = Math.max(0, (ss[it.productId] ?? 0) - it.qty)));
      db.stockistStock = { ...prev.stockistStock, [p.stockistId]: ss };
      const n = ++db.counters.misc;
      const value = Math.round(p.items.reduce((s, it) => s + it.qty * it.ptr * (1 - it.disc / 100), 0));
      const units = p.items.reduce((s, it) => s + it.qty, 0);
      const sale: SecondarySale = { id: `xss${n}`, date: ts, mrId: p.mrId, stockistId: p.stockistId, doctorId: p.doctorId, items: p.items, units, value, source: 'cbo' };
      db.secondary = [...prev.secondary, sale];
      const visit: Visit = { id: `xv${n}`, date: ts, mrId: p.mrId, doctorId: p.doctorId, outcome: 'sale', planned: true, synced: !p.offline };
      db.visits = [...prev.visits, visit];
      const mrName = D.mr.get(p.mrId)?.name ?? '';
      const mrActor: Actor = { name: `${mrName}`, initials: mrName.split(' ').map((w) => w[0]).join(''), role: 'MR' };
      audit(db, ts, mrActor, 'Field', 'change', 'Logged sale via stockist', D.doctor.get(p.doctorId)?.name ?? '', `${inr(value)} · ${units} units · ${D.partyName(p.stockistId)}`);
      audit(db, ts, AUTO, 'Stockists', 'change', 'Stockist stock reduced', D.partyName(p.stockistId), `−${units} units (daily secondary)`);
      return db;
    }
    case 'mrOrder': {
      const p = a.p;
      const n = ++db.counters.order;
      const value = Math.round(p.items.reduce((s, it) => s + it.qty * it.rate * (1 - it.disc / 100) * (1 + (D.product.get(it.productId)?.gst ?? 12) / 100), 0));
      const no = `ORD-${pad(prev.orders.length + 1)}`;
      const order: Order = { id: `o${n}`, no, date: ts, mrId: p.mrId, partyType: 'doctor', partyId: p.doctorId, items: p.items, value, status: 'pending', source: 'cbo' };
      db.orders = [...prev.orders, order];
      const m = ++db.counters.misc;
      db.visits = [...prev.visits, { id: `xv${m}`, date: ts, mrId: p.mrId, doctorId: p.doctorId, outcome: 'sale', planned: true, synced: !p.offline }];
      const mrName = D.mr.get(p.mrId)?.name ?? '';
      audit(db, ts, { name: mrName, initials: mrName.split(' ').map((w) => w[0]).join(''), role: 'MR' }, 'Billing', 'change', 'Logged HQ-direct order', no, `${inr(value)} · ${D.doctor.get(p.doctorId)?.name} · waiting in Orders to bill`);
      return db;
    }
    case 'visit': {
      const p = a.p;
      const n = ++db.counters.misc;
      db.visits = [...prev.visits, { id: `xv${n}`, date: ts, mrId: p.mrId, doctorId: p.doctorId, outcome: p.outcome, planned: true, gift: p.gift, photo: p.photo, note: p.note, synced: !p.offline }];
      const mrName = D.mr.get(p.mrId)?.name ?? '';
      const label = { sale: 'Sale', nosale: 'No sale', gift: 'Gift given', visit: 'Visit only' }[p.outcome];
      audit(db, ts, { name: mrName, initials: mrName.split(' ').map((w) => w[0]).join(''), role: 'MR' }, 'Field', 'change', 'Logged visit', D.doctor.get(p.doctorId)?.name ?? '', `${label}${p.gift ? ' · ' + p.gift : ''}${p.photo ? ' · photo attached' : ''}${p.offline ? ' · saved offline' : ''}`);
      return db;
    }
    case 'syncOffline': {
      db.visits = prev.visits.map((v) => (v.mrId === a.p.mrId && !v.synced ? { ...v, synced: true } : v));
      const n = prev.visits.filter((v) => v.mrId === a.p.mrId && !v.synced).length;
      audit(db, ts, by, 'Field', 'change', 'Synced offline entries', D.mr.get(a.p.mrId)?.name ?? '', `${n} visit${n === 1 ? '' : 's'} uploaded`);
      return db;
    }
    case 'addDoctor': {
      const p = a.p;
      const mr = D.mr.get(p.mrId)!;
      const doc: Doctor = { id: `d${prev.doctors.length + 1}`, name: p.name.startsWith('Dr.') ? p.name : `Dr. ${p.name}`, speciality: p.speciality, area: p.area, hq: mr.hq, mrId: mr.id, cls: 'B', phone: p.phone, status: 'pending', addedOn: ts.slice(0, 10), addedBy: mr.name };
      db.doctors = [...prev.doctors, doc];
      audit(db, ts, { name: mr.name, initials: mr.name.split(' ').map((w) => w[0]).join(''), role: 'MR' }, 'Doctors', 'change', 'Added doctor', doc.name, `${p.speciality} · ${p.area} · waiting for HQ approval`);
      return db;
    }
    case 'decideDoctor': {
      const doc = D.doctor.get(a.p.doctorId)!;
      db.doctors = prev.doctors.map((x) => (x.id === doc.id ? { ...x, status: a.p.decision, decidedOn: ts.slice(0, 10), decidedBy: by.name } : x));
      audit(db, ts, by, 'Doctors', 'approval', a.p.decision === 'approved' ? 'Approved doctor' : 'Rejected doctor', doc.name, `Added by ${doc.addedBy}`, 'pending', a.p.decision);
      return db;
    }
    case 'settleStatement': {
      const exists = prev.statements.find((s) => s.stockistId === a.p.stockistId && s.month === a.p.month);
      if (exists) db.statements = prev.statements.map((s) => (s === exists ? { ...s, status: 'settled' as const, settledOn: ts.slice(0, 10), settledBy: by.name } : s));
      else db.statements = [...prev.statements, { id: `st${prev.statements.length + 1}`, stockistId: a.p.stockistId, month: a.p.month, status: 'settled', settledOn: ts.slice(0, 10), settledBy: by.name }];
      audit(db, ts, by, 'Stockists', 'change', 'Settled month-end statement', D.partyName(a.p.stockistId), format(parseISO(`${a.p.month}-01`), 'MMM yyyy'), 'pending', 'settled');
      return db;
    }
    case 'supplierPayment': {
      const n = ++db.counters.misc;
      const no = `SP-${ym(ts)}-${pad(prev.supplierPayments.length + 1, 3)}`;
      db.supplierPayments = [...prev.supplierPayments, { id: `xsp${n}`, no, date: ts, amount: a.p.amount, mode: a.p.mode, ref: a.p.ref, grnIds: a.p.grnIds }];
      audit(db, ts, by, 'Accounts', 'change', 'Paid supplier', prev.manufacturer.name.replace(' (fictional)', ''), `${inr(a.p.amount)} · ${a.p.mode}`);
      return db;
    }
    case 'updateProduct': {
      const pr = D.product.get(a.p.id)!;
      db.products = prev.products.map((x) => (x.id === pr.id ? { ...x, ...a.p.patch } : x));
      for (const [k, v] of Object.entries(a.p.patch)) {
        const old = (pr as unknown as Record<string, unknown>)[k];
        if (old === v) continue;
        const fmt = (x: unknown) => (['pts', 'ptr', 'mrp'].includes(k) ? `₹${x}` : k === 'gst' ? `${x}%` : String(x));
        audit(db, ts, by, 'Masters', 'change', k === 'active' ? (v ? 'Activated product' : 'Deactivated product') : 'Edited price', pr.name, `${k.toUpperCase()} ${fmt(old)} → ${fmt(v)}`, fmt(old), fmt(v));
      }
      return db;
    }
    case 'updateMR': {
      const mr = D.mr.get(a.p.id)!;
      db.mrs = prev.mrs.map((x) => (x.id === mr.id ? { ...x, target: a.p.target } : x));
      audit(db, ts, by, 'Masters', 'change', 'Changed MR target', mr.name, `${inr(mr.target)} → ${inr(a.p.target)}`, inr(mr.target), inr(a.p.target));
      return db;
    }
    case 'updateCompany': {
      db.company = { ...prev.company, ...a.p };
      const keys = Object.keys(a.p).filter((k) => (prev.company as unknown as Record<string, unknown>)[k] !== (a.p as Record<string, unknown>)[k]);
      for (const k of keys) audit(db, ts, by, 'Masters', 'change', 'Edited company settings', k, `${(prev.company as unknown as Record<string, unknown>)[k]} → ${(a.p as Record<string, unknown>)[k]}`);
      return db;
    }
    case 'updateManufacturer': {
      db.manufacturer = { ...prev.manufacturer, ...a.p };
      audit(db, ts, by, 'Masters', 'change', 'Edited manufacturer', prev.manufacturer.name, Object.keys(a.p).join(', '));
      return db;
    }
    case 'setPerm': {
      const role = prev.roles.find((r) => r.id === a.p.roleId)!;
      db.roles = prev.roles.map((r) => (r.id === role.id ? { ...r, perms: { ...r.perms, [a.p.area]: a.p.value } } : r));
      audit(db, ts, by, 'Masters', 'change', 'Changed permission', `${role.name} · ${a.p.area}`, `${role.perms[a.p.area]} → ${a.p.value}`, role.perms[a.p.area], a.p.value);
      return db;
    }
    case 'inviteUser': {
      const ini = a.p.name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
      db.users = [...prev.users, { id: `u${prev.users.length + 1}`, name: a.p.name, initials: ini, role: a.p.role, email: a.p.email, lastActive: ts, status: 'Invited' }];
      audit(db, ts, by, 'Masters', 'change', 'Invited user', a.p.name, `${a.p.role} · ${a.p.email}`);
      return db;
    }
    case 'tourPlan': {
      const mr = D.mr.get(a.p.mrId)!;
      const areas = [...new Set(a.p.doctorIds.map((id) => D.doctor.get(id)!.area))].slice(0, 2).join(' · ');
      const existing = prev.tours.find((t) => t.mrId === mr.id && t.date === a.p.date);
      if (existing) db.tours = prev.tours.map((t) => (t === existing ? { ...t, doctorIds: a.p.doctorIds, area: areas, status: 'Approved' as const } : t));
      else db.tours = [...prev.tours, { id: `t${prev.tours.length + 1}`, mrId: mr.id, date: a.p.date, area: areas, doctorIds: a.p.doctorIds, status: 'Approved' }];
      audit(db, ts, by, 'Field', 'change', existing ? 'Updated tour plan' : 'Created tour plan', mr.name, `${format(parseISO(a.p.date), 'd MMM')} · ${a.p.doctorIds.length} doctors · ${areas}`);
      return db;
    }
    case 'approveTour': {
      const t = prev.tours.find((x) => x.id === a.p.id)!;
      db.tours = prev.tours.map((x) => (x.id === t.id ? { ...x, status: 'Approved' as const } : x));
      audit(db, ts, by, 'Field', 'approval', 'Approved tour plan', D.mr.get(t.mrId)?.name ?? '', format(parseISO(t.date), 'd MMM yyyy'), t.status, 'Approved');
      return db;
    }
    case 'schedule': {
      db.scheduled = [...prev.scheduled, { id: `sc${prev.scheduled.length + 1}`, reportId: a.p.reportId, every: a.p.every, to: a.p.to, format: a.p.format, next: '2026-12-14', active: true }];
      audit(db, ts, by, 'Reports', 'change', 'Scheduled report', a.p.reportId, `${a.p.every} · ${a.p.format} → ${a.p.to}`);
      return db;
    }
    case 'toggleSchedule': {
      const s = prev.scheduled.find((x) => x.id === a.p.id)!;
      db.scheduled = prev.scheduled.map((x) => (x.id === s.id ? { ...x, active: !x.active } : x));
      audit(db, ts, by, 'Reports', 'change', s.active ? 'Paused scheduled report' : 'Resumed scheduled report', s.reportId, s.every);
      return db;
    }
    case 'export': {
      audit(db, ts, by, a.p.area ?? 'Reports', 'export', 'Exported', a.p.what, `${a.p.format} · ${a.p.rows} rows`);
      return db;
    }
    case 'login': {
      audit(db, ts, by, 'Login', 'login', 'Signed in', a.p.channel, 'Demo session');
      return db;
    }
  }
}

/** Convenience for building line items with the right batch and price for a party. */
export function lineFor(product: Product, batchId: string, qty: number, partyType: 'stockist' | 'doctor', disc = 0): LineItem {
  return { productId: product.id, batchId, qty, rate: partyType === 'doctor' ? product.ptr : product.pts, disc };
}

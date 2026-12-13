import { addDays, differenceInCalendarDays, format, getDay, addMonths, startOfMonth } from 'date-fns';
import { makeRng } from '@/lib/rng';
import { round2 } from '@/lib/utils';
import { LAUNCH, TODAY } from '@/lib/clock';
import {
  AREAS, BANKS, COMPANY, DEMAND, DR_FIRST, DR_LAST, GIFTS, MANUFACTURER, MR_SEED, NAMED_DOCTORS, PRODUCTS, ROLES,
  SPECIALITIES, STAFF, STOCKIST_SEED, USERS,
} from './catalog';
import type {
  Adjustment, AuditEntry, Batch, Challan, DB, Doctor, EwayBill, GRN, HQ, Invoice, LineItem, MR, Note, Order, Outcome,
  Product, Receipt, SalesReturn, SecondarySale, Statement, Stockist, SupplierPayment, TourPlan, Visit, PayMode,
} from './types';

/* ------------------------------------------------------------------ */
/* Sales calendar: bills and value per window, tuned to the mockups.  */
/* ------------------------------------------------------------------ */
const SEGMENTS: { from: string; to: string; bills: number; value: number }[] = [
  { from: '2026-07-01', to: '2026-10-13', bills: 644, value: 139.2e5 },
  { from: '2026-10-14', to: '2026-11-13', bills: 188, value: 43.2e5 },
  { from: '2026-11-14', to: '2026-11-28', bills: 117, value: 24.7e5 },
  { from: '2026-11-29', to: '2026-11-30', bills: 13, value: 3.3e5 },
  { from: '2026-12-01', to: '2026-12-06', bills: 38, value: 9.2e5 },
  { from: '2026-12-07', to: '2026-12-13', bills: 46, value: 11.4e5 },
];
const MONTH_FACTOR: Record<number, number> = { 6: 0.42, 7: 0.49, 8: 0.46, 9: 0.57, 10: 0.65, 11: 0.79 };

const d = (s: string) => new Date(`${s}T00:00`);
const fmtT = (day: Date, minutes: number) => format(new Date(day.getFullYear(), day.getMonth(), day.getDate(), Math.floor(minutes / 60), minutes % 60), "yyyy-MM-dd'T'HH:mm");
const dayKey = (x: Date) => format(x, 'yyyy-MM-dd');
const pad = (n: number, w = 4) => String(n).padStart(w, '0');
const lineTaxable = (qty: number, rate: number, disc: number) => round2(qty * rate * (1 - disc / 100));

export function computeTotals(items: LineItem[], intra: boolean, products: Product[] = PRODUCTS) {
  let taxable = 0;
  let tax = 0;
  for (const it of items) {
    const p = products.find((x) => x.id === it.productId)!;
    const t = lineTaxable(it.qty, it.rate, it.disc);
    taxable += t;
    tax += (t * p.gst) / 100;
  }
  taxable = round2(taxable);
  tax = round2(tax);
  const cgst = intra ? round2(tax / 2) : 0;
  const sgst = intra ? round2(tax - cgst) : 0;
  const igst = intra ? 0 : tax;
  return { taxable, cgst, sgst, igst, total: Math.round(taxable + tax) };
}

interface PlannedBill {
  date: string;
  partyType: 'stockist' | 'doctor';
  partyId: string;
  mrId: string;
  lines: { productId: string; qty: number; disc: number }[];
}

export function buildSeed(): DB {
  const rng = makeRng(20261213);
  const days: Date[] = [];
  for (let x = LAUNCH; x <= TODAY; x = addDays(x, 1)) days.push(x);

  /* ---------------- masters ---------------- */
  const mrs: MR[] = MR_SEED.map((m, i) => ({
    id: `mr${i + 1}`,
    name: m.name,
    hq: m.hq,
    phone: `+91 9${pad(rng.int(100000000, 999999999), 9)}`.replace(/(\+91 \d{5})(\d+)/, '$1 $2'),
    joined: '2026-07-01',
    target: 0,
    manager: 'Vikas Tandon',
    status: m.status ?? 'active',
    device: rng.chance(0.8) ? 'Android' : 'iOS',
  }));
  const mrsByHq = (hq: HQ) => mrs.filter((m) => m.hq === hq);

  const stockists: Stockist[] = STOCKIST_SEED.map((s, i) => ({
    id: `s${i + 1}`,
    name: s.name,
    city: s.city,
    state: 'Uttar Pradesh',
    gstin: `09AA${String.fromCharCode(65 + i)}FS${pad(1000 + i * 37)}${String.fromCharCode(75 + (i % 10))}1Z${i % 9}`,
    contact: s.contact,
    phone: `+91 00000 1${pad(i + 1, 4)}`,
    creditDays: 30,
    onboarded: s.onboarded,
    mrId: mrsByHq(s.city)[i % mrsByHq(s.city).length]!.id,
  }));

  // doctors: 120 approved + 11 pending + 4 rejected
  const doctors: Doctor[] = [];
  const usedNames = new Set<string>();
  const docName = () => {
    for (;;) {
      const n = `Dr. ${rng.pick(DR_FIRST)} ${rng.pick(DR_LAST)}`;
      if (!usedNames.has(n)) {
        usedNames.add(n);
        return n;
      }
    }
  };
  NAMED_DOCTORS.forEach((n) => usedNames.add(n.name));
  usedNames.add('Dr. Nidhi Saxena');
  const perMr: number[] = mrs.map((_, i) => (i === 0 ? 9 : 8));
  // 9 + 14*8 = 121 -> trim one from the last MR
  perMr[14] = 7;
  let dn = 0;
  mrs.forEach((m, mi) => {
    for (let k = 0; k < perMr[mi]!; k++) {
      const named = mi === 0 && k < NAMED_DOCTORS.length ? NAMED_DOCTORS[k] : undefined;
      const early = k < 4 || rng.chance(0.25);
      const added = early ? addDays(LAUNCH, rng.int(0, 6)) : addDays(LAUNCH, Math.floor(Math.pow(rng.next(), 0.6) * 160));
      doctors.push({
        id: `d${++dn}`,
        name: named?.name ?? docName(),
        speciality: named?.speciality ?? rng.pick(SPECIALITIES),
        area: named?.area ?? rng.pick(AREAS[m.hq]),
        hq: m.hq,
        mrId: m.id,
        cls: rng.weighted(['A', 'B', 'C'] as const, [3, 4, 3]),
        phone: `+91 00000 2${pad(dn, 4)}`,
        status: 'approved',
        addedOn: format(addDays(added, -rng.int(1, 3)), 'yyyy-MM-dd'),
        addedBy: m.name,
        decidedOn: format(named || mi === 0 && k < 6 ? addDays(LAUNCH, k) : added, 'yyyy-MM-dd'),
        decidedBy: 'Vikas T.',
      });
    }
  });
  // Rahul's first 6 doctors were all there from launch
  const approvedOn = (doc: Doctor) => d(doc.decidedOn!);

  // 9 doctors that slipped off the visit plan (not visited for 30+ days)
  const dropped = new Set(rng.shuffle(doctors.filter((x) => x.mrId !== 'mr1' && d(x.decidedOn!) < d('2026-09-01'))).slice(0, 9).map((x) => x.id));

  const pendingSeed: { name: string; speciality: string; area: string; mr: number; daysAgo: number }[] = [
    { name: 'Dr. Nidhi Saxena', speciality: 'Dermatologist', area: 'Mahanagar', mr: 0, daysAgo: 0 },
    { name: docName(), speciality: 'Physician', area: 'Alambagh', mr: 1, daysAgo: 0 },
    { name: docName(), speciality: 'Paediatrician', area: 'Kidwai Nagar', mr: 4, daysAgo: 0 },
    { name: docName(), speciality: 'Gynaecologist', area: 'Sigra', mr: 8, daysAgo: 0 },
    { name: docName(), speciality: 'ENT', area: 'Aminabad', mr: 2, daysAgo: 1 },
    { name: docName(), speciality: 'Orthopaedic', area: 'Civil Lines', mr: 5, daysAgo: 1 },
    { name: docName(), speciality: 'Diabetologist', area: 'Lanka', mr: 7, daysAgo: 2 },
    { name: docName(), speciality: 'General Practitioner', area: 'Katra', mr: 10, daysAgo: 2 },
    { name: docName(), speciality: 'Cardiologist', area: 'Golghar', mr: 13, daysAgo: 3 },
    { name: docName(), speciality: 'Chest Physician', area: 'Tagore Town', mr: 11, daysAgo: 4 },
    { name: docName(), speciality: 'Physician', area: 'Arya Nagar', mr: 6, daysAgo: 5 },
  ];
  pendingSeed.forEach((p) => {
    const m = mrs[p.mr]!;
    doctors.push({
      id: `d${++dn}`, name: p.name, speciality: p.speciality, area: p.area, hq: m.hq, mrId: m.id, cls: 'B',
      phone: `+91 00000 2${pad(dn, 4)}`, status: 'pending', addedOn: format(addDays(TODAY, -p.daysAgo), 'yyyy-MM-dd'), addedBy: m.name,
    });
  });
  for (let k = 0; k < 4; k++) {
    const m = rng.pick(mrs);
    const on = addDays(LAUNCH, rng.int(20, 140));
    doctors.push({
      id: `d${++dn}`, name: docName(), speciality: rng.pick(SPECIALITIES), area: rng.pick(AREAS[m.hq]), hq: m.hq, mrId: m.id, cls: 'C',
      phone: `+91 00000 2${pad(dn, 4)}`, status: 'rejected', addedOn: format(on, 'yyyy-MM-dd'), addedBy: m.name,
      decidedOn: format(addDays(on, 1), 'yyyy-MM-dd'), decidedBy: 'Vikas T.',
    });
  }
  const approvedDocs = doctors.filter((x) => x.status === 'approved');

  /* ---------------- plan bills ---------------- */
  const planned: PlannedBill[] = [];
  const credit: Record<string, number> = {};
  const productIdx = PRODUCTS.map((_, i) => i);
  for (const seg of SEGMENTS) {
    const segDays = days.filter((x) => x >= d(seg.from) && x <= d(seg.to));
    const w = segDays.map((x) => (MONTH_FACTOR[x.getMonth()] ?? 0.5) * (0.75 + 0.5 * rng.next()) * (getDay(x) === 0 ? 0.6 : 1));
    const W = w.reduce((a, b) => a + b, 0);
    const raw = w.map((x) => (seg.bills * x) / W);
    const counts = raw.map(Math.floor);
    let left = seg.bills - counts.reduce((a, b) => a + b, 0);
    raw.map((x, i) => [x - Math.floor(x), i] as const).sort((a, b) => b[0] - a[0]).forEach(([, i]) => {
      if (left > 0) { counts[i]!++; left--; }
    });
    // values
    const bills: { day: Date; v: number; doctor: boolean }[] = [];
    segDays.forEach((day, i) => {
      for (let k = 0; k < counts[i]!; k++) {
        const doctor = rng.chance(0.06);
        bills.push({ day, v: doctor ? 0.25 + rng.next() * 0.2 : Math.pow(0.35 + rng.next() * 1.3, 1.25), doctor });
      }
    });
    const V = bills.reduce((a, b) => a + b.v, 0);
    for (const b of bills) {
      const target = (b.v / V) * seg.value;
      const active = stockists.filter((s) => d(s.onboarded) <= b.day);
      let partyType: 'stockist' | 'doctor' = b.doctor ? 'doctor' : 'stockist';
      let partyId: string;
      let mrId: string;
      if (partyType === 'doctor') {
        const docs = approvedDocs.filter((x) => approvedOn(x) <= b.day && !dropped.has(x.id));
        const doc = rng.pick(docs);
        partyId = doc.id;
        mrId = doc.mrId;
      } else {
        const s = rng.weighted(active, active.map((x) => STOCKIST_SEED[stockists.indexOf(x)]!.size * (d(x.onboarded) > addDays(TODAY, -20) ? 2.2 : 1)));
        partyId = s.id;
        const team = mrsByHq(s.city);
        const score = (m: MR) => (credit[m.id] ?? 0) / MR_SEED[mrs.indexOf(m)]!.share * (0.85 + rng.next() * 0.3);
        mrId = [...team].sort((a, b2) => score(a) - score(b2))[0]!.id;
        credit[mrId] = (credit[mrId] ?? 0) + target;
      }
      const k = partyType === 'doctor' ? rng.int(1, 2) : rng.int(2, 5);
      const chosen: number[] = [];
      while (chosen.length < k) {
        const p = rng.weighted(productIdx, DEMAND);
        if (!chosen.includes(p)) chosen.push(p);
      }
      const shares = chosen.map(() => 0.5 + rng.next());
      const S = shares.reduce((a, b2) => a + b2, 0);
      const disc = partyType === 'stockist' && rng.chance(0.25) ? rng.pick([2, 3, 5]) : 0;
      const lines = chosen.map((pi, j) => {
        const p = PRODUCTS[pi]!;
        const unit = (partyType === 'doctor' ? p.ptr : p.pts) * (1 - disc / 100) * (1 + p.gst / 100);
        const step = partyType === 'doctor' ? 1 : 5;
        const qty = Math.max(step, Math.round((target * shares[j]!) / S / unit / step) * step);
        return { productId: p.id, qty, disc };
      });
      planned.push({ date: fmtT(b.day, rng.int(10 * 60, 19 * 60)), partyType, partyId, mrId, lines });
    }
  }
  planned.sort((a, b) => a.date.localeCompare(b.date));

  /* ---------------- simulate day by day ---------------- */
  const batches: Batch[] = [];
  const grns: GRN[] = [];
  const invoices: Invoice[] = [];
  const orders: Order[] = [];
  const secondary: SecondarySale[] = [];
  const receipts: Receipt[] = [];
  const visits: Visit[] = [];
  const stockistStock: Record<string, Record<string, number>> = Object.fromEntries(stockists.map((s) => [s.id, {}]));
  const disputed = new Set<string>();
  const invoiceOpen: Record<string, number> = {};
  const monthSeq: Record<string, number> = {};
  const batchSeq: Record<string, number> = {};
  let grnN = 0;
  let rcN = 0;
  let secN = 0;
  let vN = 0;

  const demandOf = (from: Date, n: number) => {
    const to = addDays(from, n);
    const m: Record<string, number> = {};
    for (const b of planned) {
      const bd = d(b.date.slice(0, 10));
      if (bd >= from && bd < to) for (const l of b.lines) m[l.productId] = (m[l.productId] ?? 0) + l.qty;
    }
    return m;
  };
  const hqOf = (pid: string, day: Date) => batches.filter((b) => b.productId === pid && differenceInCalendarDays(d(b.expiry), day) > 150).reduce((a, b) => a + b.hqQty, 0);
  const shelf = (form: string) => (form === 'Syrup' || form === 'Drops' ? 18 : form === 'Gel' ? 30 : 24);

  const newBatch = (pid: string, grnId: string, day: Date, qty: number, expiry?: Date, mfg?: Date): Batch => {
    const p = PRODUCTS.find((x) => x.id === pid)!;
    const mf = mfg ?? addDays(day, -rng.int(25, 70));
    const key = `${p.short}${format(mf, 'yyMM')}`;
    batchSeq[key] = (batchSeq[key] ?? 0) + 1;
    const b: Batch = {
      id: `b${batches.length + 1}`,
      productId: pid,
      batchNo: `${key}${String.fromCharCode(64 + batchSeq[key]!)}`,
      mfg: format(mf, 'yyyy-MM-dd'),
      expiry: format(expiry ?? addMonths(startOfMonth(mf), shelf(p.form)), 'yyyy-MM-dd'),
      received: format(day, 'yyyy-MM-dd'),
      grnId,
      receivedQty: qty,
      hqQty: qty,
    };
    batches.push(b);
    return b;
  };

  const doGRN = (day: Date) => {
    const soon = demandOf(day, 15);
    const horizon = demandOf(day, 38);
    const id = `g${++grnN}`;
    const items: GRN['items'] = [];
    for (const p of PRODUCTS) {
      const have = hqOf(p.id, day);
      if (have > (soon[p.id] ?? 0) * 1.15 + p.reorderLevel) continue;
      const need = Math.ceil(((horizon[p.id] ?? 0) + p.reorderLevel * 2 - have) / 50) * 50;
      if (need <= 0) continue;
      const b = newBatch(p.id, id, day, need);
      items.push({ productId: p.id, batchId: b.id, qty: need, rate: round2(p.pts * 0.62) });
    }
    // short-dated lots accepted at a discount in late October (these are the "expiring soon" batches)
    if (format(day, 'yyyy-MM-dd') === '2026-10-21') {
      const lots: [string, string, number][] = [
        ['p3', '2026-12-28', 720], ['p10', '2027-01-09', 840], ['p15', '2027-01-22', 650],
        ['p28', '2027-01-31', 700], ['p29', '2027-02-06', 820], ['p14', '2027-02-10', 480],
        ['p16', '2027-03-04', 300], ['p24', '2027-03-15', 360],
      ];
      for (const [pid, exp, q] of lots) {
        const p = PRODUCTS.find((x) => x.id === pid)!;
        const b = newBatch(pid, id, day, q, d(exp), addMonths(d(exp), -shelf(p.form)));
        items.push({ productId: pid, batchId: b.id, qty: q, rate: round2(p.pts * 0.5) });
      }
    }
    if (!items.length) { grnN--; return; }
    const value = Math.round(items.reduce((a, it) => a + it.qty * it.rate * (1 + PRODUCTS.find((p) => p.id === it.productId)!.gst / 100), 0));
    grns.push({ id, no: `GRN-${format(day, 'yyMM')}-${pad(grnN, 3)}`, date: fmtT(day, 11 * 60 + rng.int(0, 90)), supplierInvoice: `ZF/${format(day, 'yy')}/${pad(4100 + grnN * 7, 5)}`, items, value });
  };

  const allocate = (pid: string, qty: number, day: Date) => {
    const out: { batchId: string; qty: number }[] = [];
    const usable = batches
      .filter((b) => b.productId === pid && b.hqQty > 0 && differenceInCalendarDays(d(b.expiry), day) > 120 && d(b.received) <= day)
      .sort((a, b) => a.received.localeCompare(b.received) || a.expiry.localeCompare(b.expiry));
    let left = qty;
    for (const b of usable) {
      if (left <= 0) break;
      const take = Math.min(left, b.hqQty);
      b.hqQty -= take;
      left -= take;
      out.push({ batchId: b.id, qty: take });
    }
    return out;
  };

  const profiles = stockists.map((s, i) => ({ id: s.id, delay: STOCKIST_SEED[i]!.delay, slow: !!STOCKIST_SEED[i]!.slow, cycle: rng.int(6, 10), offset: rng.int(0, 9) }));
  const doctorParty = new Set<string>();

  let pi = 0;
  for (const day of days) {
    const key = dayKey(day);
    const isToday = key === '2026-12-13';
    if (getDay(day) === 3) doGRN(day); // every Wednesday (1 Jul 2026 is a Wednesday)

    // invoices
    while (pi < planned.length && planned[pi]!.date.startsWith(key)) {
      const pb = planned[pi++]!;
      const items: LineItem[] = [];
      for (const l of pb.lines) {
        const p = PRODUCTS.find((x) => x.id === l.productId)!;
        for (const a of allocate(l.productId, l.qty, day)) items.push({ productId: l.productId, batchId: a.batchId, qty: a.qty, rate: pb.partyType === 'doctor' ? p.ptr : p.pts, disc: l.disc });
      }
      if (!items.length) continue;
      const ym = format(day, 'yyMM');
      monthSeq[ym] = (monthSeq[ym] ?? 0) + 1;
      const t = computeTotals(items, true);
      const inv: Invoice = {
        id: `i${invoices.length + 1}`,
        no: `BL-${ym}-${pad(monthSeq[ym]!)}`,
        date: pb.date,
        partyType: pb.partyType,
        partyId: pb.partyId,
        mrId: pb.mrId,
        orderIds: [],
        items,
        placeOfSupply: 'Uttar Pradesh',
        ...t,
        dueDate: format(addDays(day, 30), 'yyyy-MM-dd'),
        createdBy: rng.chance(0.7) ? 'Ravi K.' : 'Admin',
        status: 'open',
      };
      invoices.push(inv);
      invoiceOpen[inv.id] = inv.total;
      if (pb.partyType === 'stockist') {
        const ss = stockistStock[pb.partyId]!;
        for (const it of items) ss[it.productId] = (ss[it.productId] ?? 0) + it.qty;
        const prof = profiles.find((x) => x.id === pb.partyId)!;
        if (prof.slow && day >= d('2026-07-20') && day <= d('2026-09-10') && rng.chance(0.2)) disputed.add(inv.id);
      } else doctorParty.add(pb.partyId);
      // MR orders behind the bill
      const nOrders = pb.partyType === 'stockist' && items.length > 2 && rng.chance(0.45) ? 2 : 1;
      const split = Math.ceil(pb.lines.length / nOrders);
      for (let o = 0; o < nOrders; o++) {
        const ls = pb.lines.slice(o * split, (o + 1) * split);
        if (!ls.length) continue;
        const oi = ls.map((l) => {
          const p = PRODUCTS.find((x) => x.id === l.productId)!;
          return { productId: l.productId, qty: l.qty, rate: pb.partyType === 'doctor' ? p.ptr : p.pts, disc: l.disc };
        });
        const ord: Order = {
          id: `o${orders.length + 1}`, no: '', date: fmtT(addDays(day, -rng.int(0, 1)), rng.int(9 * 60, 18 * 60)), mrId: pb.mrId, partyType: pb.partyType,
          partyId: pb.partyId, items: oi, value: Math.round(oi.reduce((a, x) => a + lineTaxable(x.qty, x.rate, x.disc) * (1 + PRODUCTS.find((p) => p.id === x.productId)!.gst / 100), 0)),
          status: 'billed', invoiceId: inv.id, source: rng.chance(0.9) ? 'cbo' : 'phone',
        };
        if (ord.date > inv.date) ord.date = inv.date.slice(0, 11) + '09:15';
        orders.push(ord);
        inv.orderIds.push(ord.id);
      }
    }

    // secondary sales (stockist -> doctor), logged by MRs in CBO
    for (const s of stockists) {
      if (d(s.onboarded) > day) continue;
      const ss = stockistStock[s.id]!;
      const units = Object.values(ss).reduce((a, b) => a + b, 0);
      if (units < 30) continue;
      const nRec = Math.round((units * 0.0165 * (0.7 + rng.next() * 0.6)) / 26);
      const docs = approvedDocs.filter((x) => x.hq === s.city && approvedOn(x) <= day && !(dropped.has(x.id) && day > d('2026-11-01')));
      if (!docs.length) continue;
      for (let r = 0; r < nRec; r++) {
        const doc = rng.pick(docs);
        const mr = mrs.find((m) => m.id === doc.mrId)!;
        if (isToday && mr.status === 'not-started') continue;
        const avail = Object.entries(ss).filter(([, q]) => q >= 5);
        if (!avail.length) break;
        const n = Math.min(avail.length, rng.int(1, 3));
        const picks = rng.shuffle(avail).slice(0, n);
        const its = picks.map(([pid, q]) => {
          const p = PRODUCTS.find((x) => x.id === pid)!;
          const qty = Math.min(q, rng.int(2, 6) * 5);
          ss[pid] = q - qty;
          return { productId: pid, qty, ptr: p.ptr, disc: rng.chance(0.3) ? rng.pick([2, 3, 5]) : 0 };
        });
        const ts = fmtT(day, rng.int(10 * 60, isToday ? 19 * 60 : 19 * 60 + 30));
        secondary.push({
          id: `ss${++secN}`, date: ts, mrId: mr.id, stockistId: s.id, doctorId: doc.id, items: its,
          units: its.reduce((a, x) => a + x.qty, 0), value: Math.round(its.reduce((a, x) => a + lineTaxable(x.qty, x.ptr, x.disc), 0)), source: 'cbo',
        });
      }
    }

    // receipts
    if (!isToday) {
      for (const prof of profiles) {
        const s = stockists.find((x) => x.id === prof.id)!;
        if (d(s.onboarded) > day) continue;
        const idx = differenceInCalendarDays(day, LAUNCH);
        if ((idx + prof.offset) % prof.cycle !== 0) continue;
        const due = invoices.filter((iv) => iv.partyId === prof.id && invoiceOpen[iv.id]! > 0 && !disputed.has(iv.id) && differenceInCalendarDays(day, d(iv.date.slice(0, 10))) >= prof.delay);
        if (!due.length) continue;
        const amount = due.reduce((a, iv) => a + invoiceOpen[iv.id]!, 0);
        const mode: PayMode = rng.weighted(['NEFT', 'Cheque', 'UPI'] as const, [55, 30, 15]);
        const bank = rng.pick(BANKS);
        receipts.push({
          id: `r${++rcN}`, no: `RC-${format(day, 'yyMM')}-${pad(rcN)}`, date: fmtT(day, rng.int(11 * 60, 18 * 60)), partyId: prof.id, amount, mode,
          ref: mode === 'Cheque' ? `CHQ ${rng.int(100000, 999999)}` : mode === 'NEFT' ? `UTR ${bank.slice(0, 4).toUpperCase()}N${rng.int(10000000, 99999999)}` : `UPI ${rng.int(100000000000, 999999999999)}`,
          bank, allocations: due.map((iv) => ({ invoiceId: iv.id, amount: invoiceOpen[iv.id]! })), by: 'Meera S.',
        });
        due.forEach((iv) => (invoiceOpen[iv.id] = 0));
      }
      // doctors pay their direct bills by UPI within ~a week
      for (const docId of doctorParty) {
        const due = invoices.filter((iv) => iv.partyId === docId && invoiceOpen[iv.id]! > 0 && differenceInCalendarDays(day, d(iv.date.slice(0, 10))) >= 6);
        if (!due.length || !rng.chance(0.5)) continue;
        const amount = due.reduce((a, iv) => a + invoiceOpen[iv.id]!, 0);
        receipts.push({
          id: `r${++rcN}`, no: `RC-${format(day, 'yyMM')}-${pad(rcN)}`, date: fmtT(day, rng.int(11 * 60, 18 * 60)), partyId: docId, amount, mode: 'UPI',
          ref: `UPI ${rng.int(100000000000, 999999999999)}`, bank: rng.pick(BANKS), allocations: due.map((iv) => ({ invoiceId: iv.id, amount: invoiceOpen[iv.id]! })), by: 'Meera S.',
        });
        due.forEach((iv) => (invoiceOpen[iv.id] = 0));
      }
    }
  }

  // order numbers by time
  orders.sort((a, b) => a.date.localeCompare(b.date));

  /* ---------------- MR orders waiting to be billed (logged today) ---------------- */
  const shreeBalaji = stockists[0]!;
  const pend: { mr: number; party: 'stockist' | 'doctor'; partyId?: string; time: number; items: [string, number][] }[] = [
    { mr: 4, party: 'stockist', partyId: 's5', time: 10 * 60 + 5, items: [['p1', 50], ['p7', 30], ['p11', 100]] },
    { mr: 8, party: 'stockist', partyId: 's8', time: 11 * 60 + 20, items: [['p2', 60], ['p4', 40]] },
    { mr: 10, party: 'doctor', time: 12 * 60 + 10, items: [['p24', 10], ['p25', 5]] },
    { mr: 1, party: 'stockist', partyId: 's2', time: 13 * 60 + 2, items: [['p9', 40], ['p3', 50], ['p6', 30]] },
    { mr: 5, party: 'doctor', time: 14 * 60 + 25, items: [['p28', 12]] },
    { mr: 11, party: 'stockist', partyId: 's10', time: 15 * 60 + 10, items: [['p14', 40], ['p27', 30]] },
    { mr: 2, party: 'doctor', time: 16 * 60 + 35, items: [['p4', 10], ['p38', 6]] },
    { mr: 13, party: 'stockist', partyId: 's12', time: 17 * 60 + 5, items: [['p1', 20], ['p17', 30], ['p19', 30]] },
    { mr: 0, party: 'stockist', partyId: shreeBalaji.id, time: 18 * 60 + 12, items: [['p1', 60], ['p2', 40], ['p3', 20]] },
  ];
  for (const p of pend) {
    const mr = mrs[p.mr]!;
    const partyId = p.party === 'stockist' ? p.partyId! : rng.pick(approvedDocs.filter((x) => x.mrId === mr.id)).id;
    const oi = p.items.map(([pid, qty]) => {
      const pr = PRODUCTS.find((x) => x.id === pid)!;
      return { productId: pid, qty, rate: p.party === 'doctor' ? pr.ptr : pr.pts, disc: 0 };
    });
    orders.push({
      id: `o${orders.length + 1}`, no: '', date: fmtT(TODAY, p.time), mrId: mr.id, partyType: p.party, partyId, items: oi,
      value: Math.round(oi.reduce((a, x) => a + x.qty * x.rate * (1 + PRODUCTS.find((pp) => pp.id === x.productId)!.gst / 100), 0)), status: 'pending', source: 'cbo',
    });
  }
  orders.forEach((o, i) => (o.no = `ORD-${pad(i + 1)}`));

  /* ---------------- visits ---------------- */
  const tours: TourPlan[] = [];
  const secIdx = new Map<string, SecondarySale[]>();
  for (const s of secondary) {
    const k = `${s.mrId}|${s.date.slice(0, 10)}`;
    (secIdx.get(k) ?? secIdx.set(k, []).get(k)!).push(s);
  }
  const ordIdx = new Map<string, Order[]>();
  for (const o of orders.filter((z) => z.partyType === 'doctor')) {
    const k = `${o.mrId}|${o.date.slice(0, 10)}`;
    (ordIdx.get(k) ?? ordIdx.set(k, []).get(k)!).push(o);
  }
  for (const day of days) {
    const key = dayKey(day);
    const isToday = key === '2026-12-13';
    for (const mr of mrs) {
      if (isToday && mr.status === 'not-started') continue;
      const myDocs = approvedDocs.filter((x) => x.mrId === mr.id && approvedOn(x) <= day && !(dropped.has(x.id) && day > d('2026-11-01')));
      if (!myDocs.length) continue;
      const todaysSales = secIdx.get(`${mr.id}|${key}`) ?? [];
      const todaysOrders = ordIdx.get(`${mr.id}|${key}`) ?? [];
      let n = Math.min(myDocs.length, rng.int(5, 8));
      if (isToday) n = Math.min(myDocs.length, mr.id === 'mr1' ? 4 : rng.int(5, 7));
      const plan = rng.shuffle(myDocs).slice(0, n);
      let t = 9 * 60 + 30 + rng.int(0, 30);
      const used = new Set<string>();
      const push = (docId: string, outcome: Outcome, at?: string) => {
        vN++;
        visits.push({
          id: `v${vN}`, date: at ?? fmtT(day, Math.min(t, 19 * 60 + 25)), mrId: mr.id, doctorId: docId, outcome, planned: rng.chance(0.9),
          gift: outcome === 'gift' ? rng.pick(GIFTS) : undefined, photo: outcome === 'gift' ? true : undefined, synced: true,
        });
        used.add(docId);
        t += rng.int(35, 75);
      };
      if (isToday && mr.id === 'mr1') continue; // Rahul's day is scripted below
      for (const s of todaysSales) push(s.doctorId, 'sale', s.date);
      for (const o of todaysOrders) push(o.partyId, 'sale', o.date);
      for (const doc of plan) {
        if (used.has(doc.id)) continue;
        push(doc.id, rng.weighted(['visit', 'gift', 'nosale', 'sale'] as const, [35, 13, 12, 8]));
      }
    }
  }
  // Rahul's scripted day (today): 4 of 9 done, Dr. Farah Khan is next
  const rahulDocs = approvedDocs.filter((x) => x.mrId === 'mr1');
  const byName = (n: string) => rahulDocs.find((x) => x.name === n)!;
  const extra = rahulDocs.filter((x) => !NAMED_DOCTORS.some((n) => n.name === x.name));
  const rahulPlan = [extra[0]!, byName('Dr. Anjali Mehta'), byName('Dr. S. P. Shukla'), byName('Dr. Kavita Rao'), byName('Dr. Farah Khan'), byName('Dr. Manoj Verma'), ...extra.slice(1)];
  const scripted: [number, Outcome][] = [[0, 'sale'], [1, 'sale'], [2, 'visit'], [3, 'gift']];
  scripted.forEach(([i, o], k) => {
    vN++;
    visits.push({ id: `v${vN}`, date: fmtT(TODAY, 10 * 60 + 5 + k * 62), mrId: 'mr1', doctorId: rahulPlan[i]!.id, outcome: o, planned: true, gift: o === 'gift' ? 'Desk calendar 2027' : undefined, photo: o === 'gift' ? true : undefined, synced: true });
  });
  // Two of Rahul's earlier visits are still waiting to sync from his phone
  visits.filter((v) => v.mrId === 'mr1' && v.date.startsWith('2026-12-13')).slice(-2).forEach((v) => (v.synced = false));

  // Tour plans: 1 Dec to 20 Dec for every MR
  for (let x = d('2026-12-01'); x <= d('2026-12-20'); x = addDays(x, 1)) {
    const key = dayKey(x);
    for (const mr of mrs) {
      const myDocs = approvedDocs.filter((doc) => doc.mrId === mr.id && !dropped.has(doc.id));
      let ids: string[];
      if (key === '2026-12-13' && mr.id === 'mr1') ids = rahulPlan.map((z) => z.id);
      else if (key <= '2026-12-13') {
        const vs = visits.filter((v) => v.mrId === mr.id && v.date.startsWith(key)).map((v) => v.doctorId);
        ids = [...new Set(vs)];
        const extraPlanned = myDocs.filter((doc) => !ids.includes(doc.id)).slice(0, key === '2026-12-13' ? rng.int(1, 3) : rng.int(0, 1));
        ids = [...ids, ...extraPlanned.map((z) => z.id)];
      } else ids = rng.shuffle(myDocs).slice(0, Math.min(myDocs.length, rng.int(6, 8))).map((z) => z.id);
      if (!ids.length) continue;
      const areaCount: Record<string, number> = {};
      ids.forEach((id) => {
        const a = doctors.find((z) => z.id === id)!.area;
        areaCount[a] = (areaCount[a] ?? 0) + 1;
      });
      const area = Object.entries(areaCount).sort((a, b) => b[1] - a[1]).slice(0, 2).map((z) => z[0]).join(' · ');
      tours.push({ id: `t${tours.length + 1}`, mrId: mr.id, date: key, area, doctorIds: ids, status: key <= '2026-12-14' ? 'Approved' : key <= '2026-12-17' ? 'Submitted' : 'Draft' });
    }
  }

  /* ---------------- returns, notes, adjustments ---------------- */
  const notes: Note[] = [];
  const returns: SalesReturn[] = [];
  let noteN = 0;
  const stockInv = invoices.filter((iv) => iv.partyType === 'stockist');
  for (let x = addDays(LAUNCH, 30); x < TODAY; x = addDays(x, rng.int(8, 13))) {
    const cands = stockInv.filter((iv) => {
      const age = differenceInCalendarDays(x, d(iv.date.slice(0, 10)));
      return age >= 15 && age <= 60;
    });
    if (!cands.length) continue;
    const iv = rng.pick(cands);
    const it = rng.pick(iv.items);
    const qty = Math.max(5, Math.round((it.qty * (0.1 + rng.next() * 0.15)) / 5) * 5);
    const ss = stockistStock[iv.partyId]!;
    if ((ss[it.productId] ?? 0) < qty) continue;
    ss[it.productId]! -= qty;
    const reason = rng.weighted(['Breakage in transit', 'Excess / slow-moving stock', 'Short expiry'], [4, 4, 2]);
    if (reason.startsWith('Excess')) batches.find((b) => b.id === it.batchId)!.hqQty += qty;
    const p = PRODUCTS.find((z) => z.id === it.productId)!;
    const amount = Math.round(lineTaxable(qty, it.rate, it.disc) * (1 + p.gst / 100));
    const nid = `n${++noteN}`;
    const date = fmtT(x, rng.int(11 * 60, 17 * 60));
    returns.push({ id: `sr${returns.length + 1}`, no: `SR-${format(x, 'yyMM')}-${pad(returns.length + 1, 3)}`, date, invoiceId: iv.id, partyId: iv.partyId, items: [{ productId: it.productId, batchId: it.batchId, qty, rate: it.rate }], amount, reason, noteId: nid });
    notes.push({ id: nid, no: `CN-${format(x, 'yyMM')}-${pad(noteN, 3)}`, kind: 'credit', date, partyId: iv.partyId, amount, reason: `Sales return · ${reason}`, linked: iv.id });
  }
  for (let k = 0; k < 6; k++) {
    const iv = rng.pick(stockInv.filter((z) => z.date < '2026-12-01'));
    const kind = k < 4 ? 'credit' : 'debit';
    const amount = kind === 'credit' ? Math.round(iv.total * 0.02) : rng.pick([590, 1180]);
    const x = addDays(d(iv.date.slice(0, 10)), rng.int(3, 12));
    notes.push({ id: `n${++noteN}`, no: `${kind === 'credit' ? 'CN' : 'DN'}-${format(x, 'yyMM')}-${pad(noteN, 3)}`, kind, date: fmtT(x, rng.int(11 * 60, 17 * 60)), partyId: iv.partyId, amount, reason: kind === 'credit' ? 'Rate difference (scheme 2%)' : 'Cheque return charges', linked: iv.id });
  }
  notes.sort((a, b) => a.date.localeCompare(b.date));

  const adjustments: Adjustment[] = [];
  const adjSeed: [string, Adjustment['reason'], number, string][] = [
    ['2026-08-04', 'Breakage', -12, 'Carton damaged during unloading'],
    ['2026-08-29', 'Physical count', -5, 'Monthly count variance'],
    ['2026-09-16', 'Sample issue', -40, 'Issued as physician samples to Lucknow team'],
    ['2026-09-30', 'Physical count', 6, 'Found in returns rack'],
    ['2026-10-19', 'Breakage', -8, 'Bottle leakage'],
    ['2026-11-07', 'Sample issue', -30, 'Samples for Varanasi CME'],
    ['2026-11-28', 'Physical count', -4, 'Monthly count variance'],
    ['2026-12-09', 'Breakage', -10, 'Seal broken in transit'],
  ];
  for (const [date, reason, qty, note] of adjSeed) {
    const cands = batches.filter((b) => b.hqQty > 40 && b.received <= date);
    if (!cands.length) continue;
    const b = rng.pick(cands);
    b.hqQty += qty;
    adjustments.push({ id: `a${adjustments.length + 1}`, no: `ADJ-${date.slice(2, 4)}${date.slice(5, 7)}-${pad(adjustments.length + 1, 3)}`, date: `${date}T16:30`, batchId: b.id, qty, reason, note, by: 'Anita J.' });
  }

  /* ---------------- challans & e-way bills ---------------- */
  const challans: Challan[] = [];
  for (let mo = 0; mo < 6; mo++) {
    const x = addMonths(LAUNCH, mo);
    for (const mr of mrs) {
      const ds = addDays(x, rng.int(0, 3));
      if (ds > TODAY) continue;
      const its = rng.shuffle(PRODUCTS.slice(0, 20)).slice(0, rng.int(3, 5)).map((p) => ({ productId: p.id, qty: rng.int(2, 6) * 10 }));
      challans.push({ id: `c${challans.length + 1}`, no: `SC-${format(ds, 'yyMM')}-${pad(challans.length + 1, 3)}`, date: fmtT(ds, 10 * 60 + rng.int(0, 120)), kind: 'Sample', toType: 'mr', toId: mr.id, items: its, status: 'Delivered' });
    }
  }
  for (let k = 0; k < 8; k++) {
    const s = rng.pick(stockists.filter((z) => z.onboarded < '2026-11-01'));
    const ds = addDays(LAUNCH, rng.int(15, 160));
    challans.push({ id: `c${challans.length + 1}`, no: `DC-${format(ds, 'yyMM')}-${pad(challans.length + 1, 3)}`, date: fmtT(ds, 12 * 60), kind: 'Delivery', toType: 'stockist', toId: s.id, items: rng.shuffle(PRODUCTS).slice(0, 2).map((p) => ({ productId: p.id, qty: rng.int(2, 8) * 10 })), status: k < 6 ? 'Converted' : 'Issued' });
  }
  challans.sort((a, b) => a.date.localeCompare(b.date));

  const KM: Record<HQ, number> = { Lucknow: 12, Kanpur: 92, Varanasi: 318, Prayagraj: 205, Gorakhpur: 272 };
  const eways: EwayBill[] = [];
  for (const iv of invoices) {
    if (iv.total < 50000 || iv.partyType !== 'stockist') continue;
    const s = stockists.find((z) => z.id === iv.partyId)!;
    const km = KM[s.city];
    const day = d(iv.date.slice(0, 10));
    const valid = addDays(day, Math.max(1, Math.ceil(km / 200)));
    eways.push({
      id: `e${eways.length + 1}`, ewbNo: `${rng.int(1000, 9999)} ${rng.int(1000, 9999)} ${rng.int(1000, 9999)}`, invoiceId: iv.id, date: iv.date,
      vehicle: `UP32 ${String.fromCharCode(65 + rng.int(0, 25))}${String.fromCharCode(65 + rng.int(0, 25))} ${rng.int(1000, 9999)}`, distanceKm: km,
      validTill: format(valid, 'yyyy-MM-dd'), status: valid < TODAY ? 'Expired' : 'Active',
    });
  }

  /* ---------------- supplier payments ---------------- */
  const supplierPayments: SupplierPayment[] = [];
  for (const g of grns) {
    const pd = addDays(d(g.date.slice(0, 10)), 30);
    if (pd > TODAY) continue;
    supplierPayments.push({ id: `sp${supplierPayments.length + 1}`, no: `SP-${format(pd, 'yyMM')}-${pad(supplierPayments.length + 1, 3)}`, date: fmtT(pd, 15 * 60), amount: g.value, mode: 'NEFT', ref: `UTR DEMON${rng.int(10000000, 99999999)}`, grnIds: [g.id] });
  }

  /* ---------------- statements ---------------- */
  const statements: Statement[] = [];
  const nov = ['s2', 's7', 's12']; // three November statements still waiting to be settled
  for (const s of stockists) {
    for (let mo = 0; mo < 5; mo++) {
      const m0 = addMonths(LAUNCH, mo);
      const mEnd = addDays(addMonths(m0, 1), -1);
      if (d(s.onboarded) > mEnd) continue;
      const month = format(m0, 'yyyy-MM');
      const pending = month === '2026-11' && nov.includes(s.id);
      statements.push({ id: `st${statements.length + 1}`, stockistId: s.id, month, status: pending ? 'pending' : 'settled', settledOn: pending ? undefined : format(addDays(mEnd, rng.int(3, 9)), 'yyyy-MM-dd'), settledBy: pending ? undefined : 'Meera S.' });
    }
  }

  /* ---------------- MR targets ---------------- */
  for (const mr of mrs) {
    const mtd = invoices.filter((iv) => iv.mrId === mr.id && iv.date >= '2026-12-01').reduce((a, iv) => a + iv.total, 0);
    const pctT = MR_SEED[mrs.indexOf(mr)]!.pct;
    mr.target = Math.max(60000, Math.round(mtd / pctT / 5000) * 5000);
  }

  /* ---------------- audit trail ---------------- */
  const audit: AuditEntry[] = [];
  const A = (ts: string, who: keyof typeof STAFF | { name: string; initials: string; role: string }, area: AuditEntry['area'], kind: AuditEntry['kind'], action: string, target: string, change: string, before?: string, after?: string) => {
    const w = typeof who === 'string' ? STAFF[who] : who;
    audit.push({ id: '', ts, who: w.name, initials: w.initials, role: w.role, area, kind, action, target, change, before, after });
  };
  const partyName = (id: string) => stockists.find((s) => s.id === id)?.name ?? doctors.find((x) => x.id === id)?.name ?? id;
  for (const iv of invoices) {
    const who = iv.createdBy === 'Admin' ? 'admin' : 'ravi';
    const units = iv.items.reduce((a, x) => a + x.qty, 0);
    const ordNos = iv.orderIds.map((o) => orders.find((z) => z.id === o)!.no).join(', ');
    A(iv.date, who, 'Billing', 'change', 'Created invoice', iv.no, `₹${iv.total.toLocaleString('en-IN')} · ${ordNos ? 'from order ' + ordNos : partyName(iv.partyId)}`);
    A(iv.date, 'auto', 'Inventory', 'change', 'Stock moved', `${iv.items.length} batch${iv.items.length > 1 ? 'es' : ''}`, iv.partyType === 'stockist' ? `HQ −${units} → ${partyName(iv.partyId).split(' ').slice(0, 2).join(' ')} +${units}` : `HQ −${units} → ${partyName(iv.partyId)}`);
  }
  for (const r of receipts) A(r.date, 'meera', 'Accounts', 'change', 'Recorded receipt', partyName(r.partyId), `₹${r.amount.toLocaleString('en-IN')} · ${r.mode} · ${r.bank}`);
  for (const g of grns) A(g.date, 'anita', 'Inventory', 'change', 'Received stock (GRN)', g.no, `${g.items.length} batches · ₹${g.value.toLocaleString('en-IN')}`);
  for (const a of adjustments) A(a.date, 'anita', 'Inventory', 'change', 'Stock adjustment', batches.find((b) => b.id === a.batchId)!.batchNo, `${a.qty > 0 ? '+' : ''}${a.qty} · ${a.reason}`);
  for (const r of returns) A(r.date, 'ravi', 'Billing', 'change', 'Sales return', r.no, `₹${r.amount.toLocaleString('en-IN')} · ${r.reason}`);
  for (const n of notes) A(n.date, 'meera', 'Accounts', 'change', n.kind === 'credit' ? 'Issued credit note' : 'Issued debit note', n.no, `₹${n.amount.toLocaleString('en-IN')} · ${n.reason}`);
  for (const st of statements.filter((z) => z.settledOn)) A(`${st.settledOn}T12:00`, 'meera', 'Stockists', 'change', 'Settled month-end statement', partyName(st.stockistId), format(d(`${st.month}-01`), 'MMM yyyy'));
  for (const doc of doctors) {
    if (doc.status === 'pending') continue;
    A(`${doc.decidedOn}T${doc.status === 'approved' ? '21:02' : '20:15'}`, 'vikas', 'Doctors', 'approval', doc.status === 'approved' ? 'Approved doctor' : 'Rejected doctor', doc.name, `Added by ${doc.addedBy}`);
  }
  for (const sp of supplierPayments) A(sp.date, 'meera', 'Accounts', 'change', 'Paid supplier', MANUFACTURER.name.replace(' (fictional)', ''), `₹${sp.amount.toLocaleString('en-IN')} · NEFT`);
  // sign-ins for the last 30 days
  for (let x = addDays(TODAY, -30); x <= TODAY; x = addDays(x, 1)) {
    const k = dayKey(x);
    A(`${k}T09:4${rng.int(0, 9)}`, 'admin', 'Login', 'login', 'Signed in', 'Web · Chrome', 'Lucknow');
    A(`${k}T10:0${rng.int(0, 9)}`, 'meera', 'Login', 'login', 'Signed in', 'Web · Chrome', 'Lucknow');
    A(`${k}T09:5${rng.int(0, 9)}`, 'ravi', 'Login', 'login', 'Signed in', 'Web · Edge', 'Lucknow');
    if (rng.chance(0.8)) A(`${k}T10:3${rng.int(0, 9)}`, 'vikas', 'Login', 'login', 'Signed in', rng.chance(0.5) ? 'Web · Safari' : 'Web · Chrome', 'Lucknow');
    if (rng.chance(0.6)) A(`${k}T11:1${rng.int(0, 9)}`, 'anita', 'Login', 'login', 'Signed in', 'Web · Chrome', 'Lucknow');
    for (const mr of mrs) {
      if (k === '2026-12-13' && mr.status === 'not-started') continue;
      A(`${k}T09:${pad(rng.int(0, 29), 2)}`, { name: mr.name, initials: mr.name.split(' ').map((z) => z[0]).join(''), role: 'MR' }, 'Login', 'login', 'Signed in', `CBO app · ${mr.device}`, mr.hq);
    }
    if (rng.chance(0.35)) A(`${k}T17:2${rng.int(0, 9)}`, 'admin', 'Reports', 'export', 'Exported report', rng.pick(['MR-wise sales', 'Product-wise sales', 'Stock & expiry', 'Outstanding ageing']), 'Excel · 1M');
  }
  A('2026-12-01T16:05', 'meera', 'Reports', 'export', 'Exported report', 'GST export for CA', 'Excel · Nov 2026');
  A('2026-12-13T18:58', 'meera', 'Billing', 'change', 'Edited invoice', invoices.filter((iv) => iv.date.startsWith('2026-12-13'))[0]?.no ?? 'BL-2612-0080', 'Discount 2% → 3%', '2%', '3%');
  A('2026-12-13T19:30', 'admin', 'Masters', 'change', 'Edited price', 'Cefora 200 Tab', 'PTR ₹205 → ₹212', '₹205', '₹212');
  A('2026-10-21T11:40', 'admin', 'Inventory', 'change', 'Accepted short-dated lot', 'GRN with 8 short-expiry batches', 'Bought at 50% of PTS for expiry push');
  audit.sort((a, b) => a.ts.localeCompare(b.ts));
  audit.forEach((a, i) => (a.id = `au${i + 1}`));

  const scheduled = [
    { id: 'sc1', reportId: 'product-sales', every: 'Every Monday, 8:00 AM', to: 'admin@, vikas@', format: 'Excel' as const, next: '2026-12-14', active: true },
    { id: 'sc2', reportId: 'mr-sales', every: 'Daily, 9:00 PM', to: 'vikas@', format: 'PDF' as const, next: '2026-12-13', active: true },
    { id: 'sc3', reportId: 'ageing', every: '1st of every month', to: 'meera@, admin@', format: 'Excel' as const, next: '2027-01-01', active: true },
    { id: 'sc4', reportId: 'gst', every: '1st of every month', to: 'CA (external)', format: 'Excel' as const, next: '2027-01-01', active: true },
    { id: 'sc5', reportId: 'expiry', every: 'Every Friday, 6:00 PM', to: 'anita@', format: 'Excel' as const, next: '2026-12-18', active: false },
  ];

  return {
    company: COMPANY,
    manufacturer: MANUFACTURER,
    products: PRODUCTS.map((p) => ({ ...p })),
    batches,
    stockists,
    mrs,
    doctors,
    invoices,
    orders,
    secondary,
    receipts,
    grns,
    supplierPayments,
    adjustments,
    returns,
    notes,
    challans,
    eways,
    visits,
    tours,
    statements,
    audit,
    users: USERS,
    roles: ROLES,
    scheduled,
    stockistStock,
    counters: { invoice: invoices.length, order: orders.length, receipt: receipts.length, grn: grns.length, misc: 1000 },
  };
}

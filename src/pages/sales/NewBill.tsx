import * as React from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Plus, Trash2, Check, AlertTriangle, Search } from 'lucide-react';
import { toast } from 'sonner';
import { useDB, useD, useStore } from '@/store';
import { PageHeader, Button, Section, Select, Input, Pill, Segmented } from '@/components/ui';
import { fexp, rupee, rupee2 } from '@/lib/format';
import { lineTaxable, mrName } from '@/lib/biz';
import { daysToExpiry } from '@/store/derive';
import { cn, round2 } from '@/lib/utils';
import type { LineItem } from '@/data/types';

type Row = { key: number; productId: string; batchId: string; qty: number; disc: number };
const STATES = ['Uttar Pradesh', 'Bihar', 'Madhya Pradesh', 'Uttarakhand', 'Delhi', 'Rajasthan'];
const STEPS = ['Party', 'Items & batches', 'GST', 'Confirm'];

export function Steps({ step, done }: { step: number; done?: boolean }) {
  return (
    <ol className="m-0 flex max-w-[640px] list-none gap-2 p-0 text-[13px] font-semibold">
      {STEPS.map((s, i) => (
        <li key={s} className={cn('flex flex-1 flex-col gap-1.5', i <= step ? 'text-teal' : 'text-ink-muted')}>
          <span className={cn('h-[5px] rounded-[5px]', i <= step ? 'bg-teal' : 'bg-line')} />
          {i + 1} {s}{(done || i < step) && ' ✓'}
        </li>
      ))}
    </ol>
  );
}

let rk = 1;
export default function NewBill() {
  const db = useDB();
  const D = useD();
  const nav = useNavigate();
  const confirmBill = useStore((s) => s.confirmBill);
  const [sp] = useSearchParams();
  const [step, setStep] = React.useState(0);
  const [partyType, setPartyType] = React.useState<'stockist' | 'doctor'>('stockist');
  const [partyId, setPartyId] = React.useState('');
  const [mrId, setMrId] = React.useState('');
  const [orderIds, setOrderIds] = React.useState<string[]>([]);
  const [rows, setRows] = React.useState<Row[]>([]);
  const [pos, setPos] = React.useState('Uttar Pradesh');
  const [q, setQ] = React.useState('');
  const [busy, setBusy] = React.useState(false);

  const fefo = React.useCallback((productId: string, qty: number, taken: Map<string, number>) => {
    const out: Row[] = [];
    const bs = db.batches.filter((b) => b.productId === productId && b.hqQty - (taken.get(b.id) ?? 0) > 0 && daysToExpiry(b.expiry) > 90).sort((a, b) => a.expiry.localeCompare(b.expiry));
    const whole = bs.find((b) => b.hqQty - (taken.get(b.id) ?? 0) >= qty);
    if (whole) {
      taken.set(whole.id, (taken.get(whole.id) ?? 0) + qty);
      return [{ key: rk++, productId, batchId: whole.id, qty, disc: 0 }];
    }
    let left = qty;
    for (const b of bs) {
      if (left <= 0) break;
      const avail = b.hqQty - (taken.get(b.id) ?? 0);
      const t = Math.min(avail, left);
      taken.set(b.id, (taken.get(b.id) ?? 0) + t);
      out.push({ key: rk++, productId, batchId: b.id, qty: t, disc: 0 });
      left -= t;
    }
    if (!out.length) out.push({ key: rk++, productId, batchId: bs[0]?.id ?? '', qty, disc: 0 });
    return out;
  }, [db.batches]);

  const loadOrders = React.useCallback((ids: string[]) => {
    const os = ids.map((id) => db.orders.find((o) => o.id === id)).filter((o): o is NonNullable<typeof o> => !!o && o.status === 'pending');
    if (!os.length) return;
    const o = os[0]!;
    setPartyType(o.partyType);
    setPartyId(o.partyId);
    setMrId(o.mrId);
    setOrderIds(os.map((x) => x.id));
    const taken = new Map<string, number>();
    const rs: Row[] = [];
    for (const x of os) for (const it of x.items) rs.push(...fefo(it.productId, it.qty, taken).map((r) => ({ ...r, disc: it.disc })));
    setRows(rs);
    setStep(1);
  }, [db.orders, fefo]);

  React.useEffect(() => {
    const o = sp.get('order');
    if (o) { loadOrders(o.split(',')); const st = Number(sp.get('step')); if (st > 1) setTimeout(() => setStep(st), 0); return; }
    const party = sp.get('party');
    if (party && (D.stockist.has(party) || D.doctor.has(party))) {
      const type = D.stockist.has(party) ? 'stockist' : 'doctor';
      setPartyType(type);
      setPartyId(party);
      setMrId(type === 'stockist' ? D.stockist.get(party)!.mrId : D.doctor.get(party)!.mrId);
      const b = D.batch.get(sp.get('batch') ?? '');
      if (b) { setRows([{ key: rk++, productId: b.productId, batchId: b.id, qty: Math.min(b.hqQty, Number(sp.get('qty') ?? 50)), disc: Number(sp.get('disc') ?? 0) }]); setStep(1); }
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const pendingForParty = db.orders.filter((o) => o.status === 'pending' && o.partyId === partyId);
  const items: LineItem[] = rows.filter((r) => r.productId && r.batchId && r.qty > 0).map((r) => {
    const p = D.product.get(r.productId)!;
    return { productId: r.productId, batchId: r.batchId, qty: r.qty, rate: partyType === 'doctor' ? p.ptr : p.pts, disc: r.disc };
  });
  const used = new Map<string, number>();
  rows.forEach((r) => used.set(r.batchId, (used.get(r.batchId) ?? 0) + r.qty));
  const overBatch = rows.some((r) => r.batchId && (used.get(r.batchId) ?? 0) > (D.batch.get(r.batchId)?.hqQty ?? 0));
  const intra = pos === 'Uttar Pradesh';
  const slabs = new Map<number, number>();
  items.forEach((it) => { const g = D.product.get(it.productId)!.gst; slabs.set(g, (slabs.get(g) ?? 0) + lineTaxable(it)); });
  const taxable = round2([...slabs.values()].reduce((a, b) => a + b, 0));
  const tax = round2([...slabs.entries()].reduce((a, [g, t]) => a + (t * g) / 100, 0));
  const total = Math.round(taxable + tax);

  const pickParty = (type: 'stockist' | 'doctor', id: string) => {
    setPartyType(type);
    setPartyId(id);
    setOrderIds([]);
    setRows([]);
    setMrId(type === 'stockist' ? D.stockist.get(id)!.mrId : D.doctor.get(id)!.mrId);
  };
  const setRow = (key: number, patch: Partial<Row>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const addRow = () => setRows((rs) => [...rs, { key: rk++, productId: '', batchId: '', qty: 10, disc: 0 }]);

  const canNext = step === 0 ? !!partyId && !!mrId : step === 1 ? items.length > 0 && !overBatch : true;
  const confirm = () => {
    if (busy) return;
    setBusy(true);
    const impact = confirmBill({ partyType, partyId, mrId, orderIds, items, placeOfSupply: pos });
    toast.success('Bill confirmed', { description: `${rupee(total)} · ${D.partyName(partyId)}` });
    nav(`/sales/confirmed/${impact.invoiceId}`);
  };

  const parties = partyType === 'stockist'
    ? db.stockists.map((s) => ({ id: s.id, name: s.name, sub: `${s.city} · outstanding ${rupee(D.outstanding.get(s.id) ?? 0)}` }))
    : db.doctors.filter((d) => d.status === 'approved').map((d) => ({ id: d.id, name: d.name, sub: `${d.speciality} · ${d.area}, ${d.hq}` }));
  const shownParties = parties.filter((p) => !q || `${p.name} ${p.sub}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <>
      <PageHeader crumb="Sales & Billing / New bill" title="New bill" sub={orderIds.length ? <>From MR order <b className="text-ink">{orderIds.map((id) => db.orders.find((o) => o.id === id)?.no).join(', ')}</b> · all bills are on credit</> : 'Four steps: party, items, GST, confirm · all bills are on credit'} />
      <Steps step={step} />

      {step === 0 && (
        <Section title="1 · Who is this bill for?" right={<Segmented size="sm" value={partyType} onChange={(v) => { setPartyType(v); setPartyId(''); setQ(''); }} options={[{ value: 'stockist', label: 'Stockist' }, { value: 'doctor', label: 'Doctor (HQ direct)' }]} />}>
          {db.orders.some((o) => o.status === 'pending') && (
            <div className="mb-5 rounded-2xl bg-amber-soft p-4">
              <div className="text-sm font-semibold text-amber">Or start from an MR order waiting to be billed</div>
              <div className="mt-3 flex flex-wrap gap-2">
                {db.orders.filter((o) => o.status === 'pending').map((o) => (
                  <button key={o.id} type="button" onClick={() => loadOrders([o.id])} className="rounded-xl border border-[#F3D9B5] bg-white px-3 py-2 text-left text-[13px] hover:border-amber">
                    <b>{o.no}</b> · {D.partyName(o.partyId)} · {rupee(o.value)}<div className="text-xs text-ink-muted">{mrName(D, o.mrId)}</div>
                  </button>
                ))}
              </div>
            </div>
          )}
          <label className="mb-3 flex items-center gap-2 rounded-xl bg-field px-3.5 py-2.5 text-sm text-ink-muted"><Search size={16} /><input aria-label="Search party" value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${partyType === 'stockist' ? 'stockists' : 'doctors'}…`} className="w-full bg-transparent text-ink outline-none" /></label>
          <div className="grid max-h-[380px] gap-2 overflow-y-auto sm:grid-cols-2">
            {shownParties.map((p) => (
              <button key={p.id} type="button" onClick={() => pickParty(partyType, p.id)} className={cn('rounded-xl border px-4 py-3 text-left', partyId === p.id ? 'border-2 border-teal bg-mint-soft' : 'border-line hover:border-teal')}>
                <div className="font-semibold">{p.name}</div><div className="text-[13px] text-ink-muted">{p.sub}</div>
              </button>
            ))}
          </div>
          {partyId && (
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="flex flex-col gap-1.5"><span className="text-xs font-semibold text-ink-muted">MR credited with this sale</span>
                <Select value={mrId} onChange={setMrId} options={db.mrs.filter((m) => m.hq === D.partyCity(partyId)).map((m) => ({ value: m.id, label: `${m.name} (${m.hq})` }))} /></label>
              {pendingForParty.length > 0 && !orderIds.length && (
                <div className="rounded-xl bg-amber-soft p-3 text-sm">{pendingForParty.length} pending order(s) for this party. <button type="button" className="font-semibold text-amber underline" onClick={() => loadOrders(pendingForParty.map((o) => o.id))}>Bill them together</button></div>
              )}
            </div>
          )}
        </Section>
      )}

      {step === 1 && (
        <Section title="2 · Items & batches" right={<span className="text-[13px] text-ink-muted">{D.partyName(partyId)} · rate = {partyType === 'stockist' ? 'PTS' : 'PTR'} · batches picked first-expiry-first</span>}>
          <div className="flex flex-col gap-3">
            {rows.map((r) => {
              const p = D.product.get(r.productId);
              const b = D.batch.get(r.batchId);
              const bs = db.batches.filter((x) => x.productId === r.productId && x.hqQty > 0).sort((a, c) => a.expiry.localeCompare(c.expiry));
              const over = b && (used.get(b.id) ?? 0) > b.hqQty;
              const rate = p ? (partyType === 'doctor' ? p.ptr : p.pts) : 0;
              return (
                <div key={r.key} className="rounded-2xl border border-line p-4">
                  <div className="grid gap-3 md:grid-cols-[2fr_2fr_90px_80px_auto]">
                    <label className="flex flex-col gap-1"><span className="text-xs font-semibold text-ink-muted">Product</span>
                      <Select value={r.productId} onChange={(v) => { const bb = db.batches.filter((x) => x.productId === v && x.hqQty > 0 && daysToExpiry(x.expiry) > 90).sort((a, c) => a.expiry.localeCompare(c.expiry))[0]; setRow(r.key, { productId: v, batchId: bb?.id ?? '' }); }}
                        options={[{ value: '', label: 'Choose product…' }, ...db.products.filter((x) => x.active).map((x) => ({ value: x.id, label: `${x.name} · ${D.hqStock.get(x.id) ?? 0} at HQ` }))]} /></label>
                    <label className="flex flex-col gap-1"><span className="text-xs font-semibold text-ink-muted">Batch · expiry · HQ stock</span>
                      <Select value={r.batchId} onChange={(v) => setRow(r.key, { batchId: v })} options={bs.length ? bs.map((x) => ({ value: x.id, label: `${x.batchNo} · exp ${fexp(x.expiry)} · ${x.hqQty}${daysToExpiry(x.expiry) <= 90 ? ' · short expiry' : ''}` })) : [{ value: '', label: 'No stock' }]} /></label>
                    <label className="flex flex-col gap-1"><span className="text-xs font-semibold text-ink-muted">Qty</span><Input type="number" min={1} value={r.qty} onChange={(e) => setRow(r.key, { qty: Math.max(0, Number(e.target.value)) })} /></label>
                    <label className="flex flex-col gap-1"><span className="text-xs font-semibold text-ink-muted">Disc %</span><Input type="number" min={0} max={30} step={0.5} value={r.disc} onChange={(e) => setRow(r.key, { disc: Math.max(0, Math.min(30, Number(e.target.value))) })} /></label>
                    <button type="button" aria-label="Remove item" onClick={() => setRows(rows.filter((x) => x.key !== r.key))} className="self-end rounded-[10px] border border-line p-2.5 text-ink-muted hover:border-red hover:text-red"><Trash2 size={16} /></button>
                  </div>
                  {p && (
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[13px] text-ink-muted">
                      <span>PTS ₹{p.pts} · PTR ₹{p.ptr} · MRP ₹{p.mrp} · GST {p.gst}% · HSN {p.hsn}</span>
                      <span className="flex items-center gap-2">
                        {over && <Pill tone="red">Only {b!.hqQty} in this batch</Pill>}
                        {b && daysToExpiry(b.expiry) <= 90 && <Pill tone="amber"><AlertTriangle size={11} className="mr-1 inline" />Expires in {daysToExpiry(b.expiry)} days</Pill>}
                        <b className="text-ink">{r.qty} × ₹{rate}{r.disc ? ` − ${r.disc}%` : ''} = {rupee2(lineTaxable({ qty: r.qty, rate, disc: r.disc }))}</b>
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
            <button type="button" onClick={addRow} className="flex items-center justify-center gap-2 rounded-2xl border-[1.5px] border-dashed border-[#A7CFC9] p-3 text-sm font-semibold text-teal hover:bg-mint-hover"><Plus size={16} /> Add product</button>
          </div>
        </Section>
      )}

      {step === 2 && (
        <Section title="3 · GST">
          <div className="grid gap-6 md:grid-cols-[1fr_1.2fr]">
            <div className="flex flex-col gap-3">
              <label className="flex flex-col gap-1.5"><span className="text-xs font-semibold text-ink-muted">Place of supply</span><Select value={pos} onChange={setPos} options={STATES.map((s) => ({ value: s, label: s }))} /></label>
              <div className="rounded-2xl bg-mint-soft p-4 text-sm text-[#0B4F4A]">
                {intra ? <>Supply inside <b>Uttar Pradesh</b> (our state): tax is split into <b>CGST + SGST</b>.</> : <>Supply to <b>{pos}</b>, outside Uttar Pradesh: one <b>IGST</b> at the full rate.</>}
              </div>
            </div>
            <table className="t w-full text-sm">
              <thead><tr className="text-left text-xs text-ink-muted"><th className="border-b border-line py-2 font-semibold">GST slab</th><th className="border-b border-line py-2 text-right font-semibold">Taxable</th>{intra ? <><th className="border-b border-line py-2 text-right font-semibold">CGST</th><th className="border-b border-line py-2 text-right font-semibold">SGST</th></> : <th className="border-b border-line py-2 text-right font-semibold">IGST</th>}</tr></thead>
              <tbody>
                {[...slabs.entries()].map(([g, t]) => (
                  <tr key={g}><td className="border-b border-line-soft py-2.5">{g}%</td><td className="border-b border-line-soft py-2.5 text-right">{rupee2(t)}</td>
                    {intra ? <><td className="border-b border-line-soft py-2.5 text-right">{rupee2((t * g) / 200)}</td><td className="border-b border-line-soft py-2.5 text-right">{rupee2((t * g) / 200)}</td></> : <td className="border-b border-line-soft py-2.5 text-right">{rupee2((t * g) / 100)}</td>}</tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      )}

      {step === 3 && (
        <Section title="4 · Confirm">
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap justify-between gap-3">
              <div><div className="text-xs text-ink-muted">Billed to</div><div className="text-base font-bold">{D.partyName(partyId)}</div><div className="text-[13px] text-ink-muted">{D.partyCity(partyId)}, UP · on credit · MR {mrName(D, mrId)}</div></div>
              <div className="text-right"><div className="text-xs text-ink-muted">Date</div><div className="font-semibold">13 Dec 2026</div></div>
            </div>
            <div className="flex flex-col divide-y divide-line-soft text-sm">
              {items.map((it, i) => { const p = D.product.get(it.productId)!; const b = D.batch.get(it.batchId)!; return (
                <div key={i} className="flex justify-between gap-3 py-2.5"><div><div className="font-semibold">{p.name}</div><div className="text-xs text-ink-muted">{b.batchNo} · exp {fexp(b.expiry)} · {partyType === 'stockist' ? 'PTS' : 'PTR'} ₹{it.rate}{it.disc ? ` · disc ${it.disc}%` : ''}</div></div><div className="text-right"><div>{it.qty}</div><div className="text-xs text-ink-muted">{rupee(lineTaxable(it))}</div></div></div>); })}
            </div>
            <div className="flex flex-col gap-1.5 text-sm">
              <div className="flex justify-between"><span className="text-ink-muted">Taxable value</span><span>{rupee2(taxable)}</span></div>
              <div className="flex justify-between"><span className="text-ink-muted">{intra ? 'CGST + SGST' : 'IGST'}</span><span>{rupee2(tax)}</span></div>
              <div className="font-display flex justify-between border-t border-line pt-2.5 text-xl font-bold"><span>Total</span><span>{rupee(total)}</span></div>
            </div>
            <div className="rounded-2xl bg-teal-deep p-4 text-sm text-mint-text">
              Confirming will, in one step: reduce HQ stock in {new Set(items.map((i) => i.batchId)).size} batch(es){partyType === 'stockist' ? ', add the units to the stockist\'s stock' : ''}, add {rupee(total)} to the party's outstanding, credit {mrName(D, mrId)}{orderIds.length ? ', mark the MR order billed' : ''} and log it in the audit trail.
            </div>
          </div>
        </Section>
      )}

      <div className="no-print sticky bottom-20 z-10 flex items-center justify-between gap-3 rounded-2xl border border-line bg-white/95 px-4 py-3 shadow-lift backdrop-blur md:bottom-4">
        <div className="text-sm"><span className="text-ink-muted">{items.length} item{items.length === 1 ? '' : 's'} · </span><b className="font-display text-lg">{rupee(total)}</b> <span className="text-ink-muted">incl. GST</span></div>
        <div className="flex gap-2">
          {step > 0 && <Button variant="secondary" onClick={() => setStep(step - 1)}>Back</Button>}
          {step < 3 ? <Button disabled={!canNext} onClick={() => setStep(step + 1)}>{step === 1 && overBatch ? 'Fix quantities' : 'Next'}</Button>
            : <Button data-tour="confirm-bill" disabled={busy || !items.length} icon={<Check size={16} />} onClick={confirm}>Confirm bill</Button>}
        </div>
      </div>
    </>
  );
}

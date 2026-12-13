import * as React from 'react';
import { toast } from 'sonner';
import { useDB, useD, useDispatch } from '@/store';
import { useRange, inRange } from '@/lib/range';
import { DataTable, type Col } from '@/components/DataTable';
import { DateRangeControl } from '@/components/DateRange';
import { PageHeader, Button, Modal, Field, Select, Input, Kpi, KpiGrid } from '@/components/ui';
import { fdatetime, lakh, num, rupee } from '@/lib/format';
import { mrName, pName } from '@/lib/biz';
import type { SecondarySale } from '@/data/types';

export default function Secondary() {
  const db = useDB();
  const D = useD();
  const r = useRange();
  const dispatch = useDispatch();
  const rows = db.secondary.filter((s) => inRange(s.date, r.from, r.to)).slice().reverse();
  const [open, setOpen] = React.useState(false);
  const [f, setF] = React.useState({ stockistId: 's1', doctorId: '', productId: 'p1', qty: 10, disc: 0 });
  const st = D.stockist.get(f.stockistId)!;
  const docs = db.doctors.filter((d) => d.status === 'approved' && d.hq === st.city);
  const avail = db.stockistStock[f.stockistId]?.[f.productId] ?? 0;
  const p = D.product.get(f.productId)!;
  const cols: Col<SecondarySale>[] = [
    { key: 'date', header: 'Logged', muted: true, value: (s) => fdatetime(s.date) },
    { key: 'st', header: 'Stockist', th: true, value: (s) => D.partyName(s.stockistId) },
    { key: 'doc', header: 'Doctor', value: (s) => D.doctor.get(s.doctorId)?.name ?? '' },
    { key: 'mr', header: 'MR', muted: true, value: (s) => mrName(D, s.mrId) },
    { key: 'items', header: 'Products', value: (s) => s.items.map((i) => `${pName(D, i.productId)} ×${i.qty}`).join(', '), render: (s) => <span className="text-[13px] text-ink-muted">{s.items.map((i) => `${pName(D, i.productId).split(' ').slice(0, 2).join(' ')} ×${i.qty}`).join(', ')}</span> },
    { key: 'units', header: 'Units', align: 'right', value: (s) => s.units },
    { key: 'value', header: 'Value', align: 'right', value: (s) => s.value, render: (s) => <b>{rupee(s.value)}</b> },
  ];
  const save = () => {
    const doctorId = f.doctorId || docs[0]!.id;
    const doc = D.doctor.get(doctorId)!;
    dispatch('secondarySale', { mrId: doc.mrId, stockistId: f.stockistId, doctorId, items: [{ productId: f.productId, qty: f.qty, ptr: p.ptr, disc: f.disc }] });
    toast.success('Secondary sale saved', { description: `${st.name} stock −${f.qty} · ${doc.name} and ${mrName(D, doc.mrId)} +${rupee(f.qty * p.ptr * (1 - f.disc / 100))}` });
    setOpen(false);
  };
  return (
    <>
      <PageHeader crumb="Sales & Billing / Daily secondary sales" title="Daily secondary sales" sub="What stockists sold to doctors, as logged by MRs in the CBO app" right={<DateRangeControl />} />
      <KpiGrid min={200}>
        <Kpi size="md" label="Sales logged" value={num(rows.length)} note="by MRs via stockist" tone="plain" />
        <Kpi size="md" label="Units out of stockists" value={num(rows.reduce((a, s) => a + s.units, 0))} note="stockist stock −" tone="plain" />
        <Kpi size="md" label="Secondary value" value={lakh(rows.reduce((a, s) => a + s.value, 0))} note="at PTR, after discount" tone="plain" />
        <Kpi size="md" label="Doctors served" value={num(new Set(rows.map((s) => s.doctorId)).size)} note={`by ${new Set(rows.map((s) => s.mrId)).size} MRs`} tone="plain" />
      </KpiGrid>
      <DataTable rows={rows} cols={cols} rowKey={(s) => s.id} exportName="Daily secondary sales" exportArea="Billing" right={<Button onClick={() => setOpen(true)}>+ Log secondary sale</Button>}
        search={(s) => `${D.partyName(s.stockistId)} ${D.doctor.get(s.doctorId)?.name} ${mrName(D, s.mrId)}`} searchPlaceholder="Search stockist, doctor or MR…"
        filters={[
          { key: 'st', label: 'All stockists', options: db.stockists.map((s) => ({ value: s.id, label: s.name })), test: (s, v) => s.stockistId === v },
          { key: 'mr', label: 'All MRs', options: db.mrs.map((m) => ({ value: m.id, label: m.name })), test: (s, v) => s.mrId === v },
        ]} />
      <Modal open={open} onOpenChange={setOpen} title="Log a secondary sale" sub="Usually the MR does this in the CBO app; the office can also enter it."
        footer={<><Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button><Button disabled={f.qty <= 0 || f.qty > avail || !docs.length} onClick={save}>Save sale</Button></>}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Stockist"><Select value={f.stockistId} onChange={(v) => setF({ ...f, stockistId: v, doctorId: '' })} options={db.stockists.map((s) => ({ value: s.id, label: s.name }))} /></Field>
          <Field label="Doctor"><Select value={f.doctorId || docs[0]?.id || ''} onChange={(v) => setF({ ...f, doctorId: v })} options={docs.map((d) => ({ value: d.id, label: `${d.name} · ${mrName(D, d.mrId)}` }))} /></Field>
          <Field label="Product" hint={`${avail} units at this stockist · PTR ₹${p.ptr}`}><Select value={f.productId} onChange={(v) => setF({ ...f, productId: v })} options={db.products.map((x) => ({ value: x.id, label: x.name }))} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Qty"><Input type="number" min={1} value={f.qty} onChange={(e) => setF({ ...f, qty: Number(e.target.value) })} /></Field>
            <Field label="Disc %"><Input type="number" min={0} max={20} value={f.disc} onChange={(e) => setF({ ...f, disc: Number(e.target.value) })} /></Field>
          </div>
        </div>
        {f.qty > avail && <div className="mt-3 text-sm text-red">The stockist only has {avail} units of this product.</div>}
      </Modal>
    </>
  );
}

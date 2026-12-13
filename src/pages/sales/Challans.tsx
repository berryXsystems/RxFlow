import * as React from 'react';
import { toast } from 'sonner';
import { useDB, useD, useDispatch } from '@/store';
import { useRange, inRange } from '@/lib/range';
import { DataTable, type Col } from '@/components/DataTable';
import { DateRangeControl } from '@/components/DateRange';
import { PageHeader, Button, Modal, Field, Select, Input, Pill } from '@/components/ui';
import { fdate, num } from '@/lib/format';
import { mrName, pName } from '@/lib/biz';
import type { Challan } from '@/data/types';

export default function Challans() {
  const db = useDB();
  const D = useD();
  const r = useRange();
  const dispatch = useDispatch();
  const [open, setOpen] = React.useState(false);
  const [f, setF] = React.useState({ mrId: 'mr1', p1: 'p1', q1: 30, p2: 'p4', q2: 20 });
  const rows = db.challans.filter((c) => inRange(c.date, r.from, r.to)).slice().reverse();
  const cols: Col<Challan>[] = [
    { key: 'no', header: 'Challan', th: true, value: (c) => c.no },
    { key: 'kind', header: 'Type', value: (c) => c.kind, render: (c) => <Pill tone={c.kind === 'Sample' ? 'violet' : 'blue'}>{c.kind === 'Sample' ? 'Physician samples' : 'Delivery challan'}</Pill> },
    { key: 'date', header: 'Date', muted: true, value: (c) => fdate(c.date) },
    { key: 'to', header: 'To', value: (c) => (c.toType === 'mr' ? `${mrName(D, c.toId)} (MR)` : D.partyName(c.toId)) },
    { key: 'items', header: 'Items', muted: true, value: (c) => c.items.map((i) => `${pName(D, i.productId)} ×${i.qty}`).join(', ') },
    { key: 'units', header: 'Units', align: 'right', value: (c) => c.items.reduce((a, i) => a + i.qty, 0) },
    { key: 'st', header: 'Status', value: (c) => c.status, render: (c) => <Pill tone={c.status === 'Issued' ? 'amber' : 'green'}>{c.status}</Pill> },
  ];
  const save = () => {
    dispatch('challan', { kind: 'Sample', toType: 'mr', toId: f.mrId, items: [{ productId: f.p1, qty: f.q1 }, { productId: f.p2, qty: f.q2 }].filter((x) => x.qty > 0) });
    toast.success('Sample challan issued', { description: `${num(f.q1 + f.q2)} sample units to ${mrName(D, f.mrId)}` });
    setOpen(false);
  };
  const popts = db.products.map((p) => ({ value: p.id, label: p.name }));
  return (
    <>
      <PageHeader crumb="Sales & Billing / Challans & samples" title="Challans & samples" sub="Physician samples issued to MRs (not for sale) and delivery challans" right={<DateRangeControl />} />
      <DataTable rows={rows} cols={cols} rowKey={(c) => c.id} exportName="Challans and samples" exportArea="Billing" right={<Button onClick={() => setOpen(true)}>+ Sample challan</Button>}
        search={(c) => `${c.no} ${c.toType === 'mr' ? mrName(D, c.toId) : D.partyName(c.toId)}`} filters={[{ key: 'k', label: 'All types', options: [{ value: 'Sample', label: 'Samples' }, { value: 'Delivery', label: 'Delivery' }], test: (c, v) => c.kind === v }]} emptyTitle="No challans in this period" />
      <Modal open={open} onOpenChange={setOpen} title="Issue physician samples" sub="Samples are tracked separately from saleable stock." footer={<><Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={save}>Issue challan</Button></>}>
        <div className="flex flex-col gap-4">
          <Field label="MR"><Select value={f.mrId} onChange={(v) => setF({ ...f, mrId: v })} options={db.mrs.map((m) => ({ value: m.id, label: `${m.name} · ${m.hq}` }))} /></Field>
          <div className="grid grid-cols-[1fr_100px] gap-3"><Field label="Product"><Select value={f.p1} onChange={(v) => setF({ ...f, p1: v })} options={popts} /></Field><Field label="Units"><Input type="number" value={f.q1} onChange={(e) => setF({ ...f, q1: Number(e.target.value) })} /></Field></div>
          <div className="grid grid-cols-[1fr_100px] gap-3"><Field label="Product"><Select value={f.p2} onChange={(v) => setF({ ...f, p2: v })} options={popts} /></Field><Field label="Units"><Input type="number" value={f.q2} onChange={(e) => setF({ ...f, q2: Number(e.target.value) })} /></Field></div>
        </div>
      </Modal>
    </>
  );
}

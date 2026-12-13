import * as React from 'react';
import { toast } from 'sonner';
import { useDB, useD, useDispatch } from '@/store';
import { useRange, inRange } from '@/lib/range';
import { DataTable, type Col } from '@/components/DataTable';
import { DateRangeControl } from '@/components/DateRange';
import { PageHeader, Button, Modal, Field, Select, Input, Pill } from '@/components/ui';
import { fdate, fexp } from '@/lib/format';
import type { Adjustment } from '@/data/types';

const REASONS: Adjustment['reason'][] = ['Breakage', 'Physical count', 'Sample issue', 'Expired', 'Return to manufacturer'];

export default function Adjustments() {
  const db = useDB();
  const D = useD();
  const r = useRange();
  const dispatch = useDispatch();
  const [open, setOpen] = React.useState(false);
  const stocked = db.batches.filter((b) => b.hqQty > 0).sort((a, b) => (D.product.get(a.productId)!.name + a.expiry).localeCompare(D.product.get(b.productId)!.name + b.expiry));
  const [f, setF] = React.useState({ batchId: stocked[0]?.id ?? '', qty: -5, reason: 'Breakage' as Adjustment['reason'], note: '' });
  const b = D.batch.get(f.batchId);
  const rows = db.adjustments.filter((a) => inRange(a.date, r.from, r.to)).slice().reverse();
  const cols: Col<Adjustment>[] = [
    { key: 'no', header: 'Adjustment', th: true, value: (a) => a.no },
    { key: 'date', header: 'Date', muted: true, value: (a) => fdate(a.date) },
    { key: 'p', header: 'Product · batch', value: (a) => `${D.product.get(D.batch.get(a.batchId)?.productId ?? '')?.name} · ${D.batch.get(a.batchId)?.batchNo}` },
    { key: 'r', header: 'Reason', value: (a) => a.reason, render: (a) => <Pill tone={a.qty < 0 ? 'amber' : 'green'}>{a.reason}</Pill> },
    { key: 'n', header: 'Note', muted: true, value: (a) => a.note },
    { key: 'q', header: 'Units', align: 'right', value: (a) => a.qty, render: (a) => <b className={a.qty < 0 ? 'text-red' : 'text-green'}>{a.qty > 0 ? '+' : ''}{a.qty}</b> },
    { key: 'by', header: 'By', muted: true, value: (a) => a.by },
  ];
  const valid = b && f.qty !== 0 && b.hqQty + f.qty >= 0;
  const save = () => {
    dispatch('adjust', { batchId: f.batchId, qty: f.qty, reason: f.reason, note: f.note || f.reason });
    toast.success('Stock adjusted', { description: `${b!.batchNo}: ${b!.hqQty} → ${b!.hqQty + f.qty}` });
    setOpen(false);
  };
  return (
    <>
      <PageHeader crumb="Inventory / Stock adjustments" title="Stock adjustments" sub="Breakage, physical counts and sample issues — each one is in the audit log" right={<DateRangeControl />} />
      <DataTable rows={rows} cols={cols} rowKey={(a) => a.id} exportName="Stock adjustments" exportArea="Inventory" right={<Button onClick={() => setOpen(true)}>+ New adjustment</Button>} search={(a) => `${a.no} ${a.reason} ${a.note}`} emptyTitle="No adjustments in this period" emptySub="Try 'Since start'." />
      <Modal open={open} onOpenChange={setOpen} title="Adjust HQ stock" footer={<><Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button><Button disabled={!valid} onClick={save}>Save adjustment</Button></>}>
        <div className="flex flex-col gap-4">
          <Field label="Batch" hint={b ? `${b.hqQty} units at HQ now` : ''}><Select value={f.batchId} onChange={(v) => setF({ ...f, batchId: v })} options={stocked.map((x) => ({ value: x.id, label: `${D.product.get(x.productId)?.name} · ${x.batchNo} · exp ${fexp(x.expiry)} · ${x.hqQty}` }))} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Units (+ add / − remove)"><Input type="number" value={f.qty} onChange={(e) => setF({ ...f, qty: Number(e.target.value) })} /></Field>
            <Field label="Reason"><Select value={f.reason} onChange={(v) => setF({ ...f, reason: v as Adjustment['reason'] })} options={REASONS.map((x) => ({ value: x, label: x }))} /></Field>
          </div>
          <Field label="Note"><Input value={f.note} placeholder="e.g. carton damaged while unloading" onChange={(e) => setF({ ...f, note: e.target.value })} /></Field>
        </div>
      </Modal>
    </>
  );
}

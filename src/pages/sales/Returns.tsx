import * as React from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { useDB, useD, useDispatch } from '@/store';
import { useRange, inRange } from '@/lib/range';
import { DataTable, type Col } from '@/components/DataTable';
import { DateRangeControl } from '@/components/DateRange';
import { PageHeader, Button, Modal, Field, Select, Input, Pill } from '@/components/ui';
import { fdate, rupee } from '@/lib/format';
import { pName } from '@/lib/biz';
import type { SalesReturn } from '@/data/types';

const REASONS = ['Breakage in transit', 'Excess / slow-moving stock', 'Short expiry', 'Wrong product supplied'];

export default function Returns() {
  const db = useDB();
  const D = useD();
  const r = useRange();
  const dispatch = useDispatch();
  const [sp, setSp] = useSearchParams();
  const pre = sp.get('new');
  const [open, setOpen] = React.useState(!!pre);
  const recent = db.invoices.filter((i) => i.partyType === 'stockist' && i.date >= '2026-10-01').slice().reverse();
  const [invId, setInvId] = React.useState(pre ?? recent[0]?.id ?? '');
  const iv = D.invoice.get(invId);
  const [qty, setQty] = React.useState<Record<string, number>>({});
  const [reason, setReason] = React.useState(REASONS[0]!);
  React.useEffect(() => setQty({}), [invId]);
  const rows = db.returns.filter((x) => inRange(x.date, r.from, r.to)).slice().reverse();
  const cols: Col<SalesReturn>[] = [
    { key: 'no', header: 'Return', th: true, value: (x) => x.no },
    { key: 'date', header: 'Date', muted: true, value: (x) => fdate(x.date) },
    { key: 'party', header: 'Stockist', value: (x) => D.partyName(x.partyId) },
    { key: 'inv', header: 'Against bill', muted: true, value: (x) => D.invoice.get(x.invoiceId)?.no ?? '' },
    { key: 'items', header: 'Items', value: (x) => x.items.map((i) => `${pName(D, i.productId)} ×${i.qty}`).join(', ') },
    { key: 'reason', header: 'Reason', value: (x) => x.reason, render: (x) => <Pill tone={x.reason.startsWith('Breakage') ? 'red' : x.reason.startsWith('Short') ? 'amber' : 'slate'}>{x.reason}</Pill> },
    { key: 'amt', header: 'Credit note', align: 'right', value: (x) => x.amount, render: (x) => <b>{rupee(x.amount)}</b> },
  ];
  const close = () => { setOpen(false); if (pre) { sp.delete('new'); setSp(sp, { replace: true }); } };
  const items = iv ? iv.items.map((it) => ({ batchId: it.batchId, qty: qty[it.batchId] ?? 0 })).filter((x) => x.qty > 0) : [];
  const save = () => {
    dispatch('salesReturn', { invoiceId: invId, items, reason, restock: reason.startsWith('Excess') || reason.startsWith('Wrong') });
    toast.success('Return recorded', { description: 'Credit note issued and party outstanding reduced.' });
    close();
  };
  return (
    <>
      <PageHeader crumb="Sales & Billing / Sales returns" title="Sales returns" sub="Stock that came back, and why · every return issues a credit note" right={<DateRangeControl />} />
      <DataTable rows={rows} cols={cols} rowKey={(x) => x.id} exportName="Sales returns" exportArea="Billing" right={<Button onClick={() => setOpen(true)}>+ New return</Button>}
        search={(x) => `${x.no} ${D.partyName(x.partyId)} ${x.reason}`} emptyTitle="No returns in this period" />
      <Modal open={open} onOpenChange={(v) => (v ? setOpen(true) : close())} title="Record a sales return" sub="Sellable returns go back into HQ stock; damaged ones are written off."
        footer={<><Button variant="secondary" onClick={close}>Cancel</Button><Button disabled={!items.length} onClick={save}>Save return & credit note</Button></>}>
        <div className="flex flex-col gap-4">
          <Field label="Against bill"><Select value={invId} onChange={setInvId} options={(pre && iv && !recent.includes(iv) ? [iv, ...recent] : recent).slice(0, 150).map((i) => ({ value: i.id, label: `${i.no} · ${D.partyName(i.partyId)} · ${rupee(i.total)}` }))} /></Field>
          {iv?.items.map((it) => (
            <div key={it.batchId} className="flex items-center justify-between gap-3 rounded-xl bg-page px-3 py-2 text-sm">
              <span>{pName(D, it.productId)}<span className="block text-xs text-ink-muted">{D.batch.get(it.batchId)?.batchNo} · billed {it.qty}</span></span>
              <Input aria-label="Return qty" type="number" min={0} max={it.qty} className="w-24" value={qty[it.batchId] ?? 0} onChange={(e) => setQty({ ...qty, [it.batchId]: Math.max(0, Math.min(it.qty, Number(e.target.value))) })} />
            </div>
          ))}
          <Field label="Reason"><Select value={reason} onChange={setReason} options={REASONS.map((x) => ({ value: x, label: x }))} /></Field>
        </div>
      </Modal>
    </>
  );
}

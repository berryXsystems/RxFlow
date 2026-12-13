import * as React from 'react';
import { toast } from 'sonner';
import { useDB, useD, useDispatch } from '@/store';
import { useRange, inRange } from '@/lib/range';
import { DataTable, type Col } from '@/components/DataTable';
import { DateRangeControl } from '@/components/DateRange';
import { PageHeader, Button, Modal, Field, Select, Input, Pill, Segmented } from '@/components/ui';
import { fdate, rupee } from '@/lib/format';
import type { Note } from '@/data/types';

export default function Notes() {
  const db = useDB();
  const D = useD();
  const r = useRange();
  const dispatch = useDispatch();
  const [open, setOpen] = React.useState(false);
  const [f, setF] = React.useState({ kind: 'credit' as 'credit' | 'debit', partyId: 's1', linked: '', amount: 1000, reason: 'Rate difference' });
  const partyInv = db.invoices.filter((i) => i.partyId === f.partyId && (D.invoiceOpen.get(i.id) ?? 0) > 0).slice().reverse();
  const rows = db.notes.filter((n) => inRange(n.date, r.from, r.to)).slice().reverse();
  const cols: Col<Note>[] = [
    { key: 'no', header: 'Note', th: true, value: (n) => n.no },
    { key: 'kind', header: 'Type', value: (n) => n.kind, render: (n) => <Pill tone={n.kind === 'credit' ? 'green' : 'red'}>{n.kind === 'credit' ? 'Credit note' : 'Debit note'}</Pill> },
    { key: 'date', header: 'Date', muted: true, value: (n) => fdate(n.date) },
    { key: 'party', header: 'Party', value: (n) => D.partyName(n.partyId) },
    { key: 'reason', header: 'Reason', muted: true, value: (n) => n.reason },
    { key: 'inv', header: 'Bill', muted: true, value: (n) => (n.linked ? D.invoice.get(n.linked)?.no ?? '' : '—') },
    { key: 'amt', header: 'Amount', align: 'right', value: (n) => n.amount, render: (n) => <b className={n.kind === 'credit' ? 'text-green' : 'text-red'}>{n.kind === 'credit' ? '−' : '+'}{rupee(n.amount)}</b> },
  ];
  const save = () => {
    dispatch('note', { kind: f.kind, partyId: f.partyId, amount: f.amount, reason: f.reason, linked: f.linked || partyInv[0]?.id });
    toast.success(`${f.kind === 'credit' ? 'Credit' : 'Debit'} note issued`, { description: `${D.partyName(f.partyId)} outstanding ${f.kind === 'credit' ? '−' : '+'}${rupee(f.amount)}` });
    setOpen(false);
  };
  return (
    <>
      <PageHeader crumb="Sales & Billing / Credit / debit notes" title="Credit / debit notes" sub="Adjustments to party balances, linked to a bill" right={<DateRangeControl />} />
      <DataTable rows={rows} cols={cols} rowKey={(n) => n.id} exportName="Credit and debit notes" exportArea="Accounts" right={<Button onClick={() => setOpen(true)}>+ New note</Button>}
        search={(n) => `${n.no} ${D.partyName(n.partyId)} ${n.reason}`} filters={[{ key: 'k', label: 'Credit & debit', options: [{ value: 'credit', label: 'Credit notes' }, { value: 'debit', label: 'Debit notes' }], test: (n, v) => n.kind === v }]} emptyTitle="No notes in this period" />
      <Modal open={open} onOpenChange={setOpen} title="New credit / debit note" footer={<><Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button><Button disabled={f.amount <= 0} onClick={save}>Issue note</Button></>}>
        <div className="flex flex-col gap-4">
          <Segmented value={f.kind} onChange={(v) => setF({ ...f, kind: v, reason: v === 'credit' ? 'Rate difference' : 'Cheque return charges' })} options={[{ value: 'credit', label: 'Credit note (reduce due)' }, { value: 'debit', label: 'Debit note (add to due)' }]} />
          <Field label="Party"><Select value={f.partyId} onChange={(v) => setF({ ...f, partyId: v, linked: '' })} options={db.stockists.map((s) => ({ value: s.id, label: `${s.name} · due ${rupee(D.outstanding.get(s.id) ?? 0)}` }))} /></Field>
          <Field label="Against bill"><Select value={f.linked || partyInv[0]?.id || ''} onChange={(v) => setF({ ...f, linked: v })} options={partyInv.map((i) => ({ value: i.id, label: `${i.no} · ${rupee(D.invoiceOpen.get(i.id) ?? 0)} open` }))} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Amount (₹)"><Input type="number" min={1} value={f.amount} onChange={(e) => setF({ ...f, amount: Number(e.target.value) })} /></Field>
            <Field label="Reason"><Input value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} /></Field>
          </div>
        </div>
      </Modal>
    </>
  );
}

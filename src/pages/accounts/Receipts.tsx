import * as React from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { useDB, useD, useDispatch } from '@/store';
import { useRange, inRange } from '@/lib/range';
import { DataTable, type Col } from '@/components/DataTable';
import { DateRangeControl } from '@/components/DateRange';
import { PageHeader, Button, Modal, Field, Select, Input, Pill, Segmented } from '@/components/ui';
import { fdatetime, lakh, rupee } from '@/lib/format';
import { BANKS } from '@/data/catalog';
import type { PayMode, Receipt } from '@/data/types';

export default function Receipts() {
  const db = useDB();
  const D = useD();
  const r = useRange();
  const dispatch = useDispatch();
  const [sp, setSp] = useSearchParams();
  const [open, setOpen] = React.useState(sp.get('new') === '1');
  const parties = [...D.outstanding.entries()].filter(([, v]) => v > 0.5).sort((a, b) => b[1] - a[1]);
  const [party, setParty] = React.useState(sp.get('party') ?? parties[0]?.[0] ?? 's1');
  const due = D.outstanding.get(party) ?? 0;
  const [amount, setAmount] = React.useState(0);
  const [mode, setMode] = React.useState<PayMode>('NEFT');
  const [ref, setRef] = React.useState('');
  const [bank, setBank] = React.useState('HDFC');
  React.useEffect(() => setAmount(Math.round(Math.min(due, (D.ageing.get(party)?.[1] ?? 0) + (D.ageing.get(party)?.[2] ?? 0) + (D.ageing.get(party)?.[3] ?? 0)) || Math.round(due / 2))), [party]); // eslint-disable-line react-hooks/exhaustive-deps
  const rows = db.receipts.filter((x) => inRange(x.date, r.from, r.to)).slice().reverse();
  const tone = { NEFT: 'blue', Cheque: 'violet', UPI: 'teal' } as const;
  const cols: Col<Receipt>[] = [
    { key: 'no', header: 'Receipt', th: true, value: (x) => x.no },
    { key: 'd', header: 'Date', muted: true, value: (x) => fdatetime(x.date) },
    { key: 'p', header: 'Party', value: (x) => D.partyName(x.partyId) },
    { key: 'm', header: 'Mode', value: (x) => x.mode, render: (x) => <Pill tone={tone[x.mode]}>{x.mode}</Pill> },
    { key: 'ref', header: 'Reference', muted: true, value: (x) => `${x.ref} · ${x.bank}` },
    { key: 'bills', header: 'Bills settled', align: 'right', value: (x) => x.allocations.length },
    { key: 'a', header: 'Amount', align: 'right', value: (x) => x.amount, render: (x) => <b>{rupee(x.amount)}</b> },
  ];
  const close = () => { setOpen(false); sp.delete('new'); sp.delete('party'); setSp(sp, { replace: true }); };
  const save = () => {
    dispatch('receipt', { partyId: party, amount, mode, ref: ref || (mode === 'Cheque' ? `CHQ ${Math.floor(100000 + Math.random() * 899999)}` : mode === 'NEFT' ? `UTR ${bank.slice(0, 4).toUpperCase()}N${Math.floor(1e7 + Math.random() * 8e7)}` : `UPI ${Math.floor(1e11 + Math.random() * 8e11)}`), bank });
    toast.success('Receipt recorded', { description: `${D.partyName(party)} outstanding ${rupee(due)} → ${rupee(due - amount)}` });
    close();
  };
  return (
    <>
      <PageHeader crumb="Accounts / Receipts" title="Receipts" sub={<>{rows.length} receipts · {lakh(rows.reduce((a, x) => a + x.amount, 0))} collected · oldest bills are settled first</>} right={<DateRangeControl />} />
      <DataTable rows={rows} cols={cols} rowKey={(x) => x.id} exportName="Receipts" exportArea="Accounts" pdf right={<Button onClick={() => setOpen(true)}>+ Record receipt</Button>}
        search={(x) => `${x.no} ${D.partyName(x.partyId)} ${x.ref}`} filters={[{ key: 'm', label: 'All modes', options: ['NEFT', 'Cheque', 'UPI'].map((v) => ({ value: v, label: v })), test: (x, v) => x.mode === v }]} />
      <Modal open={open} onOpenChange={(v) => (v ? setOpen(true) : close())} title="Record a receipt" sub="The amount settles the party's oldest open bills first."
        footer={<><Button variant="secondary" onClick={close}>Cancel</Button><Button disabled={amount <= 0 || amount > due + 0.5} onClick={save}>Save receipt</Button></>}>
        <div className="flex flex-col gap-4">
          <Field label="Party"><Select value={party} onChange={setParty} options={parties.map(([id, v]) => ({ value: id, label: `${D.partyName(id)} · due ${rupee(v)}` }))} /></Field>
          <Segmented value={mode} onChange={setMode} options={(['Cheque', 'NEFT', 'UPI'] as PayMode[]).map((m) => ({ value: m, label: m }))} />
          <div className="grid grid-cols-2 gap-3">
            <Field label="Amount (₹)"><Input type="number" min={1} value={amount} onChange={(e) => setAmount(Number(e.target.value))} /></Field>
            <Field label="Bank"><Select value={bank} onChange={setBank} options={BANKS.map((b) => ({ value: b, label: b }))} /></Field>
          </div>
          <Field label={mode === 'Cheque' ? 'Cheque no' : mode === 'NEFT' ? 'UTR no' : 'UPI reference'}><Input value={ref} placeholder="Auto-filled if left blank" onChange={(e) => setRef(e.target.value)} /></Field>
          <div className="rounded-2xl bg-mint-soft p-4 text-sm text-[#0B4F4A]">Outstanding <b>{rupee(due)}</b> → <b>{rupee(Math.max(0, due - amount))}</b> after this receipt.</div>
        </div>
      </Modal>
    </>
  );
}

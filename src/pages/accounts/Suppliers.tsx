import * as React from 'react';
import { toast } from 'sonner';
import { useDB, useDispatch } from '@/store';
import { DataTable, type Col } from '@/components/DataTable';
import { PageHeader, Button, Modal, Field, Select, Pill, Kpi, KpiGrid, Section } from '@/components/ui';
import { fdate, lakh, rupee } from '@/lib/format';
import type { PayMode, SupplierPayment } from '@/data/types';

export default function Suppliers() {
  const db = useDB();
  const dispatch = useDispatch();
  const paid = new Set(db.supplierPayments.flatMap((p) => p.grnIds));
  const unpaid = db.grns.filter((g) => !paid.has(g.id));
  const due = unpaid.reduce((a, g) => a + g.value, 0);
  const [open, setOpen] = React.useState(false);
  const [sel, setSel] = React.useState<string[]>([]);
  const [mode, setMode] = React.useState<PayMode>('NEFT');
  React.useEffect(() => { if (open) setSel(unpaid.map((g) => g.id)); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const amt = db.grns.filter((g) => sel.includes(g.id)).reduce((a, g) => a + g.value, 0);
  const cols: Col<SupplierPayment>[] = [
    { key: 'no', header: 'Payment', th: true, value: (p) => p.no },
    { key: 'd', header: 'Date', muted: true, value: (p) => fdate(p.date) },
    { key: 'm', header: 'Mode', value: (p) => p.mode, render: (p) => <Pill tone={p.mode === 'NEFT' ? 'blue' : 'violet'}>{p.mode}</Pill> },
    { key: 'r', header: 'Reference', muted: true, value: (p) => p.ref },
    { key: 'g', header: 'GRNs', value: (p) => p.grnIds.map((id) => db.grns.find((g) => g.id === id)?.no).join(', ') },
    { key: 'a', header: 'Amount', align: 'right', value: (p) => p.amount, render: (p) => <b>{rupee(p.amount)}</b> },
  ];
  const save = () => {
    dispatch('supplierPayment', { amount: Math.round(amt * 100) / 100, mode, ref: mode === 'NEFT' ? `UTR SBIN${Math.floor(1e9 + Math.random() * 8e9)}` : `CHQ ${Math.floor(100000 + Math.random() * 899999)}`, grnIds: sel });
    toast.success('Supplier paid', { description: `${rupee(amt)} to ${db.manufacturer.name.replace(' (fictional)', '')}` });
    setOpen(false);
  };
  return (
    <>
      <PageHeader crumb="Accounts / Supplier payments" title="Supplier payments" sub={`What we owe ${db.manufacturer.name.replace(' (fictional)', '')} for stock received`} />
      <KpiGrid min={200}>
        <Kpi size="md" label="Payable now" value={lakh(due)} note={`${unpaid.length} unpaid GRNs`} tone={due ? 'amber' : 'green'} />
        <Kpi size="md" label="Paid to date" value={lakh(db.supplierPayments.reduce((a, p) => a + p.amount, 0))} note={`${db.supplierPayments.length} payments`} tone="plain" />
        <Kpi size="md" label="Credit terms" value={db.manufacturer.terms} note={`lead time ${db.manufacturer.leadDays} days`} tone="plain" />
      </KpiGrid>
      {unpaid.length > 0 && (
        <Section title="Unpaid GRNs" right={<Button size="sm" onClick={() => setOpen(true)}>Pay supplier</Button>}>
          <div className="flex flex-col divide-y divide-line-soft text-sm">{unpaid.map((g) => <div key={g.id} className="flex justify-between py-2.5"><span>{g.no} · {fdate(g.date)} <span className="text-ink-muted">· {g.supplierInvoice}</span></span><b>{rupee(g.value)}</b></div>)}</div>
        </Section>
      )}
      <DataTable title="Payments made" rows={db.supplierPayments.slice().reverse()} cols={cols} rowKey={(p) => p.id} exportName="Supplier payments" exportArea="Accounts" search={(p) => `${p.no} ${p.ref}`} />
      <Modal open={open} onOpenChange={setOpen} title="Pay supplier" footer={<><Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button><Button disabled={!sel.length} onClick={save}>Pay {rupee(amt)}</Button></>}>
        <div className="flex flex-col gap-3">
          {unpaid.map((g) => (
            <label key={g.id} className="flex cursor-pointer items-center justify-between rounded-xl bg-page px-3 py-2.5 text-sm">
              <span className="flex items-center gap-2.5"><input type="checkbox" className="accent-teal" checked={sel.includes(g.id)} onChange={(e) => setSel(e.target.checked ? [...sel, g.id] : sel.filter((x) => x !== g.id))} />{g.no} · {fdate(g.date)}</span><b>{rupee(g.value)}</b>
            </label>
          ))}
          <Field label="Mode"><Select value={mode} onChange={(v) => setMode(v as PayMode)} options={[{ value: 'NEFT', label: 'NEFT' }, { value: 'Cheque', label: 'Cheque' }]} /></Field>
        </div>
      </Modal>
    </>
  );
}

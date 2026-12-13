import * as React from 'react';
import { toast } from 'sonner';
import { useDB, useDispatch } from '@/store';
import { PageHeader, Section, Field, Input, Button } from '@/components/ui';
import type { Company as C } from '@/data/types';

export default function Company() {
  const db = useDB();
  const dispatch = useDispatch();
  const c = db.company;
  const [f, setF] = React.useState<C>(c);
  React.useEffect(() => setF(c), [c]);
  const dirty = JSON.stringify(f) !== JSON.stringify(c);
  const set = (k: keyof C) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: k === 'creditDays' ? Number(e.target.value) : e.target.value });
  const nextNo = `${f.invoicePrefix}-2612-${String(db.invoices.filter((i) => i.no.startsWith('BL-2612-')).length + 1).padStart(4, '0')}`;
  return (
    <>
      <PageHeader crumb="Settings / Company & invoice settings" title="Company & invoice settings" sub="Printed on every invoice, statement and report" />
      <div className="flex flex-wrap gap-[18px]">
        <Section title="Company" className="flex-[3_1_420px]">
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2"><Field label="Legal name"><Input value={f.name} onChange={set('name')} /></Field></div>
            <Field label="GSTIN"><Input value={f.gstin} onChange={set('gstin')} /></Field>
            <Field label="Drug licence no"><Input value={f.dl} onChange={set('dl')} /></Field>
            <div className="sm:col-span-2"><Field label="Address"><Input value={f.address} onChange={set('address')} /></Field></div>
            <Field label="City"><Input value={f.city} onChange={set('city')} /></Field>
            <Field label="State"><Input value={f.state} onChange={set('state')} /></Field>
            <Field label="Phone"><Input value={f.phone} onChange={set('phone')} /></Field>
            <Field label="Email"><Input value={f.email} onChange={set('email')} /></Field>
          </div>
        </Section>
        <Section title="Invoices" className="flex-[2_1_300px]">
          <div className="mt-4 flex flex-col gap-4">
            <Field label="Invoice prefix" hint={<>Next bill: <b>{nextNo}</b></>}><Input value={f.invoicePrefix} onChange={set('invoicePrefix')} /></Field>
            <Field label="Credit days" hint="All bills are on credit"><Input type="number" value={f.creditDays} onChange={set('creditDays')} /></Field>
            <Field label="Bank details on invoice"><Input value={f.bank} onChange={set('bank')} /></Field>
            <Field label="Terms printed on invoice"><Input value={f.terms} onChange={set('terms')} /></Field>
            <div className="text-[13px] text-ink-muted">Payments accepted: Cheque, NEFT, UPI.</div>
          </div>
        </Section>
      </div>
      <div className="flex justify-end gap-2">
        <Button variant="secondary" disabled={!dirty} onClick={() => setF(c)}>Discard</Button>
        <Button disabled={!dirty} onClick={() => { dispatch('updateCompany', f); toast.success('Settings saved', { description: 'Changes are recorded in the audit log.' }); }}>Save changes</Button>
      </div>
    </>
  );
}

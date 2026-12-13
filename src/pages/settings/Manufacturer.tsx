import * as React from 'react';
import { toast } from 'sonner';
import { useDB, useDispatch } from '@/store';
import { PageHeader, Section, Field, Input, Button, DL } from '@/components/ui';
import { lakh, fdate } from '@/lib/format';

export default function Manufacturer() {
  const db = useDB();
  const dispatch = useDispatch();
  const m = db.manufacturer;
  const [f, setF] = React.useState(m);
  React.useEffect(() => setF(m), [m]);
  const dirty = JSON.stringify(f) !== JSON.stringify(m);
  const paid = new Set(db.supplierPayments.flatMap((p) => p.grnIds));
  const lastGrn = db.grns[db.grns.length - 1];
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: k === 'leadDays' ? Number(e.target.value) : e.target.value });
  return (
    <>
      <PageHeader crumb="Settings / Manufacturer" title="Manufacturer" sub="The third-party manufacturer that makes all our products" />
      <div className="flex flex-wrap gap-[18px]">
        <Section title="Details" className="flex-[3_1_420px]">
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Name"><Input value={f.name} onChange={set('name')} /></Field>
            <Field label="GSTIN"><Input value={f.gstin} onChange={set('gstin')} /></Field>
            <div className="sm:col-span-2"><Field label="Address"><Input value={f.address} onChange={set('address')} /></Field></div>
            <Field label="Contact person"><Input value={f.contact} onChange={set('contact')} /></Field>
            <Field label="Phone"><Input value={f.phone} onChange={set('phone')} /></Field>
            <Field label="Payment terms"><Input value={f.terms} onChange={set('terms')} /></Field>
            <Field label="Lead time (days)" hint="Used by the reorder planner"><Input type="number" value={f.leadDays} onChange={set('leadDays')} /></Field>
          </div>
          <div className="mt-5 flex justify-end gap-2">
            <Button variant="secondary" disabled={!dirty} onClick={() => setF(m)}>Discard</Button>
            <Button disabled={!dirty} onClick={() => { dispatch('updateManufacturer', f); toast.success('Manufacturer updated'); }}>Save changes</Button>
          </div>
        </Section>
        <Section title="With us" className="flex-[2_1_260px]">
          <div className="mt-3"><DL rows={[['Products made', String(db.products.length)], ['Deliveries (GRNs)', String(db.grns.length)], ['Last delivery', lastGrn ? fdate(lastGrn.date) : '—'], ['Bought to date', lakh(db.grns.reduce((a, g) => a + g.value, 0))], ['Unpaid', lakh(db.grns.filter((g) => !paid.has(g.id)).reduce((a, g) => a + g.value, 0))]]} /></div>
        </Section>
      </div>
    </>
  );
}

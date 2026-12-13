import * as React from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { useDB, useD, useDispatch } from '@/store';
import { DataTable, type Col } from '@/components/DataTable';
import { PageHeader, Button, Modal, Field, Select, Input, Pill } from '@/components/ui';
import { fdate, rupee } from '@/lib/format';
import type { EwayBill } from '@/data/types';

const KM: Record<string, number> = { Lucknow: 12, Kanpur: 92, Varanasi: 318, Prayagraj: 205, Gorakhpur: 272 };

export default function Eway() {
  const db = useDB();
  const D = useD();
  const dispatch = useDispatch();
  const [sp, setSp] = useSearchParams();
  const pre = sp.get('new');
  const [open, setOpen] = React.useState(!!pre);
  const without = db.invoices.filter((i) => i.partyType === 'stockist' && !db.eways.some((e) => e.invoiceId === i.id)).slice().reverse().slice(0, 80);
  const [invId, setInvId] = React.useState(pre ?? without.find((i) => i.total >= 50000)?.id ?? without[0]?.id ?? '');
  const [vehicle, setVehicle] = React.useState('UP32 KT 4471');
  const iv = D.invoice.get(invId);
  const km = iv ? KM[D.partyCity(iv.partyId)] ?? 50 : 0;
  const rows = db.eways.slice().reverse();
  const cols: Col<EwayBill>[] = [
    { key: 'no', header: 'E-way bill no', th: true, value: (e) => e.ewbNo },
    { key: 'inv', header: 'Bill', value: (e) => D.invoice.get(e.invoiceId)?.no ?? '' },
    { key: 'date', header: 'Generated', muted: true, value: (e) => fdate(e.date) },
    { key: 'party', header: 'To', value: (e) => D.partyName(D.invoice.get(e.invoiceId)?.partyId ?? '') },
    { key: 'veh', header: 'Vehicle', muted: true, value: (e) => e.vehicle },
    { key: 'km', header: 'Distance', align: 'right', value: (e) => `${e.distanceKm} km` },
    { key: 'val', header: 'Bill value', align: 'right', value: (e) => D.invoice.get(e.invoiceId)?.total ?? 0, render: (e) => rupee(D.invoice.get(e.invoiceId)?.total ?? 0) },
    { key: 'st', header: 'Status', value: (e) => e.status, render: (e) => <Pill tone={e.status === 'Active' ? 'green' : 'slate'}>{e.status} · till {fdate(e.validTill)}</Pill> },
  ];
  const close = () => { setOpen(false); if (pre) { sp.delete('new'); setSp(sp, { replace: true }); } };
  const save = () => {
    const ewb = `${Math.floor(1000 + Math.random() * 8999)} ${Math.floor(1000 + Math.random() * 8999)} ${Math.floor(1000 + Math.random() * 8999)}`;
    dispatch('eway', { invoiceId: invId, vehicle, distanceKm: km, ewbNo: ewb });
    toast.success('E-way bill generated', { description: `${ewb} · ${iv?.no}` });
    close();
  };
  return (
    <>
      <PageHeader crumb="Sales & Billing / E-way bills" title="E-way bills" sub="Needed for bills above ₹50,000 moving by road" />
      <DataTable rows={rows} cols={cols} rowKey={(e) => e.id} exportName="E-way bills" exportArea="Billing" right={<Button onClick={() => setOpen(true)}>+ Generate e-way bill</Button>}
        search={(e) => `${e.ewbNo} ${D.invoice.get(e.invoiceId)?.no} ${e.vehicle}`} filters={[{ key: 's', label: 'All statuses', options: [{ value: 'Active', label: 'Active' }, { value: 'Expired', label: 'Expired' }], test: (e, v) => e.status === v }]} />
      <Modal open={open} onOpenChange={(v) => (v ? setOpen(true) : close())} title="Generate e-way bill" sub="Demo only — no request is sent to the GST portal." footer={<><Button variant="secondary" onClick={close}>Cancel</Button><Button disabled={!iv || !vehicle} onClick={save}>Generate</Button></>}>
        <div className="flex flex-col gap-4">
          <Field label="Bill"><Select value={invId} onChange={setInvId} options={(iv && !without.includes(iv) ? [iv, ...without] : without).map((i) => ({ value: i.id, label: `${i.no} · ${D.partyName(i.partyId)} · ${rupee(i.total)}` }))} /></Field>
          {iv && iv.total < 50000 && <div className="rounded-xl bg-amber-soft px-3 py-2 text-sm text-amber">This bill is below ₹50,000, so an e-way bill is optional.</div>}
          <div className="grid grid-cols-2 gap-3">
            <Field label="Vehicle number"><Input value={vehicle} onChange={(e) => setVehicle(e.target.value.toUpperCase())} /></Field>
            <Field label="Distance" hint="From Lucknow HQ"><Input value={`${km} km`} readOnly /></Field>
          </div>
        </div>
      </Modal>
    </>
  );
}

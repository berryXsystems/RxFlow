import { useDB, useD } from '@/store';
import { useRange, inRange } from '@/lib/range';
import { DataTable, type Col } from '@/components/DataTable';
import { DateRangeControl } from '@/components/DateRange';
import { PageHeader, Pill } from '@/components/ui';
import { fdate, lakh, rupee } from '@/lib/format';
import { invoiceStatus, mrName, HQ_OPTS } from '@/lib/biz';
import { useOpenParam } from '@/lib/hooks';
import { InvoiceDrawer } from './InvoiceDrawer';
import type { Invoice } from '@/data/types';

export default function Invoices() {
  const db = useDB();
  const D = useD();
  const r = useRange();
  const [open, setOpen] = useOpenParam();
  const rows = db.invoices.filter((i) => inRange(i.date, r.from, r.to)).slice().reverse();
  const cols: Col<Invoice>[] = [
    { key: 'no', header: 'Bill no', th: true, value: (i) => i.no },
    { key: 'date', header: 'Date', muted: true, value: (i) => fdate(i.date) },
    { key: 'party', header: 'Party', value: (i) => D.partyName(i.partyId), render: (i) => <div><div className="font-medium">{D.partyName(i.partyId)}</div><div className="text-xs text-ink-muted">{D.partyCity(i.partyId)}{i.partyType === 'doctor' ? ' · HQ direct' : ''}</div></div> },
    { key: 'mr', header: 'MR', muted: true, value: (i) => mrName(D, i.mrId) },
    { key: 'items', header: 'Items', align: 'right', value: (i) => i.items.length },
    { key: 'total', header: 'Amount', align: 'right', value: (i) => i.total, render: (i) => <b>{rupee(i.total)}</b> },
    { key: 'status', header: 'Status', value: (i) => invoiceStatus(i, D).label, render: (i) => { const s = invoiceStatus(i, D); return <Pill tone={s.tone}>{s.label}</Pill>; } },
  ];
  return (
    <>
      <PageHeader crumb="Sales & Billing / Invoices" title="Invoices" sub={<>{rows.length} bills · {lakh(rows.reduce((a, i) => a + i.total, 0))} incl. GST · all on credit</>} right={<DateRangeControl />} />
      <DataTable rows={rows} cols={cols} rowKey={(i) => i.id} onRowClick={(i) => setOpen(i.id)} exportName="Invoices" exportArea="Billing" pdf
        search={(i) => `${i.no} ${D.partyName(i.partyId)} ${mrName(D, i.mrId)}`} searchPlaceholder="Search bill no, party or MR…"
        filters={[
          { key: 'st', label: 'All statuses', options: ['Due', 'Overdue', '90+ days', 'Part paid', 'Paid'].map((v) => ({ value: v, label: v })), test: (i, v) => invoiceStatus(i, D).label === v },
          { key: 'hq', label: 'All HQs', options: HQ_OPTS, test: (i, v) => D.partyCity(i.partyId) === v },
          { key: 'pt', label: 'All parties', options: [{ value: 'stockist', label: 'Stockists' }, { value: 'doctor', label: 'Doctors (HQ direct)' }], test: (i, v) => i.partyType === v },
        ]} />
      <InvoiceDrawer id={open} onClose={() => setOpen(null)} />
    </>
  );
}

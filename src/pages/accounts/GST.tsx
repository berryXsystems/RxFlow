import * as React from 'react';
import { format, parseISO } from 'date-fns';
import { Download } from 'lucide-react';
import { useDB, useD } from '@/store';
import { exportExcel } from '@/lib/export';
import { PageHeader, Button, Chips, Kpi, KpiGrid, Section } from '@/components/ui';
import { DataTable, type Col } from '@/components/DataTable';
import { lakh, rupee2, fdate } from '@/lib/format';
import { lineTaxable } from '@/lib/biz';
import type { Invoice } from '@/data/types';

const MONTHS = ['2026-12', '2026-11', '2026-10', '2026-09', '2026-08', '2026-07'];

export default function GST() {
  const db = useDB();
  const D = useD();
  const [month, setMonth] = React.useState('2026-11');
  const inv = db.invoices.filter((i) => i.date.startsWith(month) && i.status === 'open');
  const b2b = inv.filter((i) => i.partyType === 'stockist');
  const b2c = inv.filter((i) => i.partyType === 'doctor');
  const t = (k: 'taxable' | 'cgst' | 'sgst' | 'igst' | 'total', xs: Invoice[] = inv) => xs.reduce((a, i) => a + i[k], 0);
  const hsn = new Map<string, { hsn: string; desc: string; qty: number; taxable: number; rate: number; tax: number }>();
  for (const i of inv) for (const it of i.items) {
    const p = D.product.get(it.productId)!;
    const key = `${p.hsn}-${p.gst}`;
    const row = hsn.get(key) ?? { hsn: p.hsn, desc: p.category, qty: 0, taxable: 0, rate: p.gst, tax: 0 };
    const tx = lineTaxable(it);
    row.qty += it.qty; row.taxable += tx; row.tax += (tx * p.gst) / 100;
    hsn.set(key, row);
  }
  const hsnRows = [...hsn.values()].sort((a, b) => b.taxable - a.taxable);
  const r2 = (n: number) => Math.round(n * 100) / 100;
  const label = format(parseISO(`${month}-01`), 'MMMM yyyy');
  const download = () => exportExcel(`GSTR-1 ${label}`, [
    { name: 'B2B', rows: b2b, cols: [
      { header: 'GSTIN of recipient', value: (i: Invoice) => D.stockist.get(i.partyId)?.gstin ?? '' },
      { header: 'Receiver name', value: (i: Invoice) => D.partyName(i.partyId) },
      { header: 'Invoice number', value: (i: Invoice) => i.no },
      { header: 'Invoice date', value: (i: Invoice) => format(parseISO(i.date), 'dd-MMM-yyyy') },
      { header: 'Invoice value', value: (i: Invoice) => r2(i.total) },
      { header: 'Place of supply', value: (i: Invoice) => i.placeOfSupply },
      { header: 'Taxable value', value: (i: Invoice) => r2(i.taxable) },
      { header: 'CGST', value: (i: Invoice) => r2(i.cgst) }, { header: 'SGST', value: (i: Invoice) => r2(i.sgst) }, { header: 'IGST', value: (i: Invoice) => r2(i.igst) },
    ] },
    { name: 'B2C', rows: b2c, cols: [
      { header: 'Invoice number', value: (i: Invoice) => i.no }, { header: 'Invoice date', value: (i: Invoice) => format(parseISO(i.date), 'dd-MMM-yyyy') },
      { header: 'Place of supply', value: () => '09-Uttar Pradesh' }, { header: 'Taxable value', value: (i: Invoice) => r2(i.taxable) },
      { header: 'CGST', value: (i: Invoice) => r2(i.cgst) }, { header: 'SGST', value: (i: Invoice) => r2(i.sgst) },
    ] },
    { name: 'HSN', rows: hsnRows, cols: [
      { header: 'HSN', value: (h: (typeof hsnRows)[number]) => h.hsn }, { header: 'Description', value: (h: (typeof hsnRows)[number]) => h.desc }, { header: 'UQC', value: () => 'NOS' }, { header: 'Total quantity', value: (h: (typeof hsnRows)[number]) => h.qty },
      { header: 'Taxable value', value: (h: (typeof hsnRows)[number]) => r2(h.taxable) }, { header: 'Rate %', value: (h: (typeof hsnRows)[number]) => h.rate }, { header: 'Tax amount', value: (h: (typeof hsnRows)[number]) => r2(h.tax) },
    ] },
  ] as never, { what: `GSTR-1 ${label}`, area: 'Accounts' });
  const cols: Col<(typeof hsnRows)[number]>[] = [
    { key: 'h', header: 'HSN', th: true, value: (h: (typeof hsnRows)[number]) => h.hsn },
    { key: 'd', header: 'Description', muted: true, value: (h: (typeof hsnRows)[number]) => h.desc },
    { key: 'q', header: 'Qty', align: 'right', value: (h: (typeof hsnRows)[number]) => h.qty },
    { key: 'r', header: 'GST rate', align: 'right', value: (h: (typeof hsnRows)[number]) => `${h.rate}%` },
    { key: 't', header: 'Taxable', align: 'right', value: (h: (typeof hsnRows)[number]) => r2(h.taxable), render: (h) => rupee2(h.taxable) },
    { key: 'x', header: 'Tax', align: 'right', value: (h: (typeof hsnRows)[number]) => r2(h.tax), render: (h) => <b>{rupee2(h.tax)}</b> },
  ];
  return (
    <>
      <PageHeader crumb="Accounts / GST & export" title="GST & export" sub={`Outward supplies for ${label} · bills from ${fdate(`${month}-01`)}`} right={<Button onClick={download}><Download size={15} /> Download GSTR-1 (Excel)</Button>} />
      <Chips value={month} onChange={setMonth} options={MONTHS.map((m) => ({ value: m, label: format(parseISO(`${m}-01`), 'MMM yyyy') }))} />
      <KpiGrid>
        <Kpi label="Taxable value" value={lakh(t('taxable'))} note={`${inv.length} bills`} tone="plain" />
        <Kpi label="CGST + SGST" value={lakh(t('cgst') + t('sgst'))} note="supplies within UP" tone="plain" />
        <Kpi label="IGST" value={lakh(t('igst'))} note="supplies outside UP" tone="plain" />
        <Kpi label="Invoice value" value={lakh(t('total'))} note={`B2B ${b2b.length} · B2C ${b2c.length}`} tone="plain" />
      </KpiGrid>
      <Section title="Return summary">
        <div className="grid gap-3 text-sm sm:grid-cols-2">
          <div className="rounded-2xl bg-page p-4"><div className="font-semibold">B2B — stockists (GSTIN)</div><div className="mt-1 text-ink-muted">{b2b.length} invoices · taxable {rupee2(t('taxable', b2b))} · tax {rupee2(t('cgst', b2b) + t('sgst', b2b) + t('igst', b2b))}</div></div>
          <div className="rounded-2xl bg-page p-4"><div className="font-semibold">B2C — doctors (unregistered)</div><div className="mt-1 text-ink-muted">{b2c.length} invoices · taxable {rupee2(t('taxable', b2c))} · tax {rupee2(t('cgst', b2c) + t('sgst', b2c))}</div></div>
        </div>
      </Section>
      <DataTable title="HSN summary" rows={hsnRows} cols={cols} rowKey={(h: (typeof hsnRows)[number]) => `${h.hsn}-${h.rate}`} exportName={`HSN summary ${label}`} exportArea="Accounts" />
    </>
  );
}

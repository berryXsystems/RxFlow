import { useSearchParams } from 'react-router-dom';
import { useDB, useD } from '@/store';
import { DataTable, type Col } from '@/components/DataTable';
import { PageHeader, Pill, Chips } from '@/components/ui';
import { fdate, fexp, num, rupee } from '@/lib/format';
import { daysToExpiry } from '@/store/derive';
import type { Batch } from '@/data/types';

export default function Batches() {
  const db = useDB();
  const D = useD();
  const [sp, setSp] = useSearchParams();
  const win = sp.get('filter') ?? 'stock';
  const rows = db.batches
    .filter((b) => (win === 'all' ? true : win === 'stock' ? b.hqQty > 0 : b.hqQty > 0 && daysToExpiry(b.expiry) <= Number(win)))
    .slice().sort((a, b) => a.expiry.localeCompare(b.expiry));
  const tone = (d: number) => (d <= 30 ? 'red' : d <= 90 ? 'amber' : d <= 180 ? 'blue' : 'green') as 'red' | 'amber' | 'blue' | 'green';
  const cols: Col<Batch>[] = [
    { key: 'b', header: 'Batch', th: true, value: (b) => b.batchNo },
    { key: 'p', header: 'Product', value: (b) => D.product.get(b.productId)?.name ?? '' },
    { key: 'mfg', header: 'Mfg', muted: true, value: (b) => fexp(b.mfg) },
    { key: 'exp', header: 'Expiry', value: (b) => fexp(b.expiry) },
    { key: 'days', header: 'Days left', value: (b) => daysToExpiry(b.expiry), render: (b) => <Pill tone={tone(daysToExpiry(b.expiry))}>{daysToExpiry(b.expiry)} days</Pill> },
    { key: 'rec', header: 'Received', muted: true, value: (b) => `${fdate(b.received)} · ${b.receivedQty}` },
    { key: 'hq', header: 'At HQ', align: 'right', value: (b) => b.hqQty, render: (b) => <b>{num(b.hqQty)}</b> },
    { key: 'val', header: 'Value (PTS)', align: 'right', value: (b) => b.hqQty * (D.product.get(b.productId)?.pts ?? 0), render: (b) => rupee(b.hqQty * (D.product.get(b.productId)?.pts ?? 0)) },
  ];
  return (
    <>
      <PageHeader crumb="Inventory / Batches & expiry" title="Batches & expiry" sub="Every batch, oldest expiry first. Bills pick batches first-expiry-first." />
      <Chips value={win} onChange={(v) => { sp.set('filter', v); setSp(sp, { replace: true }); }} options={[{ value: 'stock', label: 'In stock' }, { value: '60', label: 'Expiring ≤ 60 days' }, { value: '90', label: '≤ 90 days' }, { value: '180', label: '≤ 180 days' }, { value: 'all', label: 'All batches' }]} />
      <DataTable rows={rows} cols={cols} rowKey={(b) => b.id} exportName="Batches and expiry" exportArea="Inventory" pdf search={(b) => `${b.batchNo} ${D.product.get(b.productId)?.name}`} searchPlaceholder="Search batch or product…" pageSize={40} emptyTitle="No batches in this window" />
    </>
  );
}

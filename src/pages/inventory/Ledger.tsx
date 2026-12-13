import * as React from 'react';
import { useDB, useD } from '@/store';
import { useRange, inRange } from '@/lib/range';
import { DataTable, type Col } from '@/components/DataTable';
import { DateRangeControl } from '@/components/DateRange';
import { PageHeader, Pill, Select } from '@/components/ui';
import { fdatetime, num } from '@/lib/format';

interface Mv { id: string; date: string; kind: 'GRN' | 'Bill' | 'Return' | 'Adjustment'; ref: string; productId: string; batch: string; qty: number; party: string }

export default function Ledger() {
  const db = useDB();
  const D = useD();
  const r = useRange();
  const [pid, setPid] = React.useState('p1');
  const all = React.useMemo(() => {
    const m: Mv[] = [];
    for (const g of db.grns) g.items.forEach((it, i) => m.push({ id: `${g.id}-${i}`, date: g.date, kind: 'GRN', ref: g.no, productId: it.productId, batch: D.batch.get(it.batchId)?.batchNo ?? '', qty: it.qty, party: 'Manufacturer' }));
    for (const iv of db.invoices) iv.items.forEach((it, i) => m.push({ id: `${iv.id}-${i}`, date: iv.date, kind: 'Bill', ref: iv.no, productId: it.productId, batch: D.batch.get(it.batchId)?.batchNo ?? '', qty: -it.qty, party: D.partyName(iv.partyId) }));
    for (const rt of db.returns) if (/Excess|Wrong/.test(rt.reason)) rt.items.forEach((it, i) => m.push({ id: `${rt.id}-${i}`, date: rt.date, kind: 'Return', ref: rt.no, productId: it.productId, batch: D.batch.get(it.batchId)?.batchNo ?? '', qty: it.qty, party: D.partyName(rt.partyId) }));
    for (const a of db.adjustments) { const b = D.batch.get(a.batchId); if (b) m.push({ id: a.id, date: a.date, kind: 'Adjustment', ref: a.no, productId: b.productId, batch: b.batchNo, qty: a.qty, party: a.reason }); }
    return m.sort((a, b) => a.date.localeCompare(b.date));
  }, [db, D]);
  const forP = all.filter((m) => pid === 'all' || m.productId === pid);
  let bal = 0;
  const withBal = forP.map((m) => ({ ...m, bal: (bal += m.qty) }));
  const rows = withBal.filter((m) => inRange(m.date, r.from, r.to)).reverse();
  const tone = { GRN: 'green', Bill: 'teal', Return: 'blue', Adjustment: 'amber' } as const;
  const cols: Col<(typeof rows)[number]>[] = [
    { key: 'd', header: 'Date', muted: true, value: (m) => fdatetime(m.date) },
    { key: 'k', header: 'Type', value: (m) => m.kind, render: (m) => <Pill tone={tone[m.kind]}>{m.kind}</Pill> },
    { key: 'ref', header: 'Reference', th: true, value: (m) => m.ref },
    ...(pid === 'all' ? [{ key: 'p', header: 'Product', value: (m: Mv) => D.product.get(m.productId)?.name ?? '' }] : []),
    { key: 'b', header: 'Batch', muted: true, value: (m) => m.batch },
    { key: 'party', header: 'Party / reason', value: (m) => m.party },
    { key: 'q', header: 'In / out', align: 'right', value: (m) => m.qty, render: (m) => <b className={m.qty < 0 ? 'text-red' : 'text-green'}>{m.qty > 0 ? '+' : ''}{num(m.qty)}</b> },
    ...(pid !== 'all' ? [{ key: 'bal', header: 'Balance', align: 'right' as const, value: (m: (typeof rows)[number]) => m.bal, render: (m: (typeof rows)[number]) => num(m.bal) }] : []),
  ];
  return (
    <>
      <PageHeader crumb="Inventory / Stock movement ledger" title="Stock movement ledger" sub="Every unit in and out of HQ, with a running balance per product" right={<DateRangeControl />} />
      <div className="max-w-sm"><Select ariaLabel="Product" value={pid} onChange={setPid} options={[{ value: 'all', label: 'All products' }, ...db.products.map((p) => ({ value: p.id, label: `${p.name} · ${num(D.hqStock.get(p.id) ?? 0)} at HQ` }))]} /></div>
      <DataTable rows={rows} cols={cols} rowKey={(m) => m.id} exportName="Stock movement ledger" exportArea="Inventory" search={(m) => `${m.ref} ${m.party} ${m.batch}`} searchPlaceholder="Search reference, party or batch…"
        filters={[{ key: 'k', label: 'All movements', options: ['GRN', 'Bill', 'Return', 'Adjustment'].map((v) => ({ value: v, label: v })), test: (m, v) => m.kind === v }]} pageSize={40} />
    </>
  );
}

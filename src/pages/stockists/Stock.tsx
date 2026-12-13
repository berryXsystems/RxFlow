import { useSearchParams } from 'react-router-dom';
import { useDB, useD } from '@/store';
import { DataTable, type Col } from '@/components/DataTable';
import { PageHeader, Select, Kpi, KpiGrid } from '@/components/ui';
import { lakh, num, rupee } from '@/lib/format';
import { inRange } from '@/lib/range';

export default function StockAtStockists() {
  const db = useDB();
  const D = useD();
  const [sp, setSp] = useSearchParams();
  const sid = sp.get('s') ?? 'all';
  const ids = sid === 'all' ? db.stockists.map((s) => s.id) : [sid];
  const sold30 = new Map<string, number>();
  db.secondary.filter((x) => ids.includes(x.stockistId) && inRange(x.date, '2026-11-14', '2026-12-13')).forEach((x) => x.items.forEach((i) => sold30.set(i.productId, (sold30.get(i.productId) ?? 0) + i.qty)));
  const units = new Map<string, number>();
  ids.forEach((id) => Object.entries(db.stockistStock[id] ?? {}).forEach(([pid, q]) => units.set(pid, (units.get(pid) ?? 0) + q)));
  const rows = db.products.map((p) => ({ p, units: units.get(p.id) ?? 0, sold: sold30.get(p.id) ?? 0 })).filter((r) => r.units > 0 || r.sold > 0);
  const value = rows.reduce((a, r) => a + r.units * r.p.pts, 0);
  const cover = (r: (typeof rows)[number]) => (r.sold ? Math.round(r.units / (r.sold / 30)) : 999);
  const cols: Col<(typeof rows)[number]>[] = [
    { key: 'p', header: 'Product', th: true, value: (r) => r.p.name },
    { key: 'u', header: 'Units on hand', align: 'right', value: (r) => r.units, render: (r) => <b>{num(r.units)}</b> },
    { key: 'v', header: 'Value (PTS)', align: 'right', value: (r) => r.units * r.p.pts, render: (r) => rupee(r.units * r.p.pts) },
    { key: 's', header: 'Sold to doctors, 30 days', align: 'right', value: (r) => r.sold, render: (r) => num(r.sold) },
    { key: 'c', header: 'Days of cover', align: 'right', value: (r) => cover(r), render: (r) => (cover(r) >= 999 ? '—' : `${cover(r)} days`) },
  ];
  return (
    <>
      <PageHeader crumb="Stockists / Stock at stockists" title="Stock at stockists" sub="Received from HQ minus what MRs logged as sold to doctors" right={<div className="w-72"><Select ariaLabel="Stockist" value={sid} onChange={(v) => { sp.set('s', v); setSp(sp, { replace: true }); }} options={[{ value: 'all', label: 'All stockists' }, ...db.stockists.map((s) => ({ value: s.id, label: s.name }))]} /></div>} />
      <KpiGrid min={200}>
        <Kpi size="md" label="Units on hand" value={num(rows.reduce((a, r) => a + r.units, 0))} note={sid === 'all' ? `${db.stockists.length} stockists` : D.partyName(sid)} tone="plain" />
        <Kpi size="md" label="Value at PTS" value={lakh(value)} note="stock in the market" tone="plain" />
        <Kpi size="md" label="Sold in 30 days" value={num(rows.reduce((a, r) => a + r.sold, 0))} note="units, logged by MRs" tone="plain" />
      </KpiGrid>
      <DataTable rows={rows} cols={cols} rowKey={(r) => r.p.id} exportName={`Stock at ${sid === 'all' ? 'all stockists' : D.partyName(sid)}`} exportArea="Stockists" search={(r) => r.p.name} pageSize={40} />
    </>
  );
}

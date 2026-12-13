import * as React from 'react';
import { useNavigate } from 'react-router-dom';
import { useDB, useD } from '@/store';
import { DataTable, type Col } from '@/components/DataTable';
import { PageHeader, Pill, Button } from '@/components/ui';
import { num, rupee } from '@/lib/format';
import { reorderPlan } from './data';

export default function Reorder() {
  const db = useDB();
  const D = useD();
  const nav = useNavigate();
  const rows = reorderPlan(db, D);
  const [sel, setSel] = React.useState<string[]>(() => rows.filter((r) => r.urgency !== 'Healthy' && r.suggest > 0).map((r) => r.p.id));
  const cols: Col<(typeof rows)[number]>[] = [
    { key: 'x', header: '', noExport: true, render: (r) => <input type="checkbox" aria-label={`Select ${r.p.name}`} className="accent-teal" checked={sel.includes(r.p.id)} onClick={(e) => e.stopPropagation()} onChange={(e) => setSel(e.target.checked ? [...sel, r.p.id] : sel.filter((x) => x !== r.p.id))} /> },
    { key: 'p', header: 'Product', th: true, value: (r) => r.p.name },
    { key: 's', header: 'HQ stock', align: 'right', value: (r) => r.stock, render: (r) => num(r.stock) },
    { key: 'd', header: 'Sells / day', align: 'right', value: (r) => r.daily.toFixed(1) },
    { key: 'c', header: 'Days of cover', align: 'right', value: (r) => (r.cover >= 999 ? '' : Math.round(r.cover)), render: (r) => (r.cover >= 999 ? '—' : <b className={r.cover < 21 ? 'text-red' : ''}>{Math.round(r.cover)}</b>) },
    { key: 'q', header: 'Suggested order', align: 'right', value: (r) => r.suggest, render: (r) => (r.suggest ? <b>{num(r.suggest)}</b> : '—') },
    { key: 'v', header: 'Approx. cost', align: 'right', value: (r) => Math.round(r.suggest * r.p.pts * 0.62), render: (r) => (r.suggest ? rupee(r.suggest * r.p.pts * 0.62) : '—') },
    { key: 'u', header: 'Status', value: (r) => r.urgency, render: (r) => <Pill tone={r.urgency === 'Order now' ? 'red' : r.urgency === 'Order this week' ? 'amber' : 'green'}>{r.urgency}</Pill> },
  ];
  const picked = rows.filter((r) => sel.includes(r.p.id) && r.suggest > 0);
  return (
    <>
      <PageHeader crumb="Insights / Reorder planner" title="Reorder planner" sub={`Suggested quantity = 30 days of demand + ${db.manufacturer.leadDays}-day lead time + reorder buffer − stock`}
        right={<Button disabled={!picked.length} onClick={() => nav(`/inventory/grn?new=1&lines=${picked.map((r) => `${r.p.id}:${r.suggest}`).join(',')}`)}>Prepare GRN for {picked.length} product{picked.length === 1 ? '' : 's'}</Button>} />
      <DataTable rows={rows} cols={cols} rowKey={(r) => r.p.id} exportName="Reorder plan" exportArea="Inventory" pdf search={(r) => r.p.name} pageSize={40}
        filters={[{ key: 'u', label: 'All products', options: ['Order now', 'Order this week', 'Healthy'].map((v) => ({ value: v, label: v })), test: (r, v) => r.urgency === v }]} />
    </>
  );
}

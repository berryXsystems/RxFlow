import { useNavigate } from 'react-router-dom';
import { useDB, useD } from '@/store';
import { DataTable, type Col } from '@/components/DataTable';
import { PageHeader, Pill, Button, Kpi, KpiGrid } from '@/components/ui';
import { fexp, lakh, num, rupee } from '@/lib/format';
import { expiryPlan } from './data';

export default function ExpiryPush() {
  const db = useDB();
  const D = useD();
  const nav = useNavigate();
  const rows = expiryPlan(db, D);
  const cols: Col<(typeof rows)[number]>[] = [
    { key: 'p', header: 'Product · batch', th: true, value: (r) => `${r.p.name} · ${r.b.batchNo}`, render: (r) => <div><div>{r.p.name}</div><div className="text-xs font-normal text-ink-muted">{r.b.batchNo} · exp {fexp(r.b.expiry)}</div></div> },
    { key: 'd', header: 'Days left', value: (r) => r.days, render: (r) => <Pill tone={r.days <= 60 ? 'red' : r.days <= 90 ? 'amber' : 'blue'}>{r.days} days</Pill> },
    { key: 'q', header: 'Units at HQ', align: 'right', value: (r) => r.b.hqQty, render: (r) => num(r.b.hqQty) },
    { key: 'v', header: 'At risk', align: 'right', value: (r) => Math.round(r.value), render: (r) => <b>{rupee(r.value)}</b> },
    { key: 'b', header: 'Best stockist to push to', value: (r) => (r.best ? D.partyName(r.best) : '—'), render: (r) => (r.best ? <span>{D.partyName(r.best)}<span className="block text-xs text-ink-muted">bought {num(r.bestQty)} in 60 days</span></span> : <span className="text-ink-muted">No recent buyer</span>) },
    { key: 'o', header: 'Offer', value: (r) => `${r.disc}%`, render: (r) => `${r.disc}% off` },
    { key: 'a', header: '', noExport: true, render: (r) => (r.best ? <Button size="sm" onClick={(e) => { e.stopPropagation(); nav(`/sales/new?party=${r.best}&batch=${r.b.id}&qty=${Math.min(r.b.hqQty, Math.max(20, Math.round(r.bestQty / 2 / 10) * 10))}&disc=${r.disc}`); }}>Bill it</Button> : null) },
  ];
  const d90 = rows.filter((r) => r.days <= 90);
  return (
    <>
      <PageHeader crumb="Insights / Expiry push plan" title="Expiry push plan" sub="Short-dated batches, who to sell them to, and at what discount" />
      <KpiGrid min={200}>
        <Kpi size="md" label="Within 90 days" value={lakh(d90.reduce((a, r) => a + r.value, 0))} note={`${d90.length} batches`} tone="red" />
        <Kpi size="md" label="Within 150 days" value={lakh(rows.reduce((a, r) => a + r.value, 0))} note={`${rows.length} batches`} tone="amber" />
        <Kpi size="md" label="Units to move" value={num(rows.reduce((a, r) => a + r.b.hqQty, 0))} note="at HQ" tone="plain" />
      </KpiGrid>
      <DataTable rows={rows} cols={cols} rowKey={(r) => r.b.id} exportName="Expiry push plan" exportArea="Inventory" pdf search={(r) => `${r.p.name} ${r.b.batchNo}`} emptyTitle="Nothing short-dated" emptySub="No batch expires in the next 150 days." />
      <div className="text-[13px] text-ink-muted">New bills skip batches with less than 90 days left, so short-dated stock only moves when you push it deliberately from here.</div>
    </>
  );
}

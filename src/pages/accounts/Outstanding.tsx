import { useNavigate } from 'react-router-dom';
import { useD, useDB } from '@/store';
import { DataTable, type Col } from '@/components/DataTable';
import { PageHeader, Pill, Kpi, KpiGrid } from '@/components/ui';
import { lakh, rupee } from '@/lib/format';

export default function Outstanding() {
  const db = useDB();
  const D = useD();
  const nav = useNavigate();
  const rows = [...D.outstanding.entries()].filter(([, v]) => v > 0.5).map(([id, v]) => ({ id, v, a: D.ageing.get(id) ?? [0, 0, 0, 0], type: D.stockist.has(id) ? 'Stockist' : 'Doctor' })).sort((a, b) => b.v - a.v);
  const sum = (i: number) => rows.reduce((s, r) => s + r.a[i]!, 0);
  const cell = (n: number, warn?: boolean) => (n > 0.5 ? <span className={warn ? 'font-semibold text-red' : ''}>{rupee(n)}</span> : <span className="text-ink-muted">—</span>);
  const cols: Col<(typeof rows)[number]>[] = [
    { key: 'p', header: 'Party', th: true, value: (r) => D.partyName(r.id), render: (r) => <div><div>{D.partyName(r.id)}</div><div className="text-xs font-normal text-ink-muted">{r.type} · {D.partyCity(r.id)}</div></div> },
    { key: 'a0', header: '0–30', align: 'right', value: (r) => Math.round(r.a[0]), render: (r) => cell(r.a[0]) },
    { key: 'a1', header: '31–60', align: 'right', value: (r) => Math.round(r.a[1]), render: (r) => cell(r.a[1]) },
    { key: 'a2', header: '61–90', align: 'right', value: (r) => Math.round(r.a[2]), render: (r) => cell(r.a[2]) },
    { key: 'a3', header: '90+', align: 'right', value: (r) => Math.round(r.a[3]), render: (r) => cell(r.a[3], true) },
    { key: 't', header: 'Total', align: 'right', value: (r) => Math.round(r.v), render: (r) => <b>{rupee(r.v)}</b> },
    { key: 's', header: 'Status', value: (r) => (r.a[3] > 0.5 ? '90+ overdue' : r.a[1] + r.a[2] > 0.5 ? 'Overdue' : 'Within terms'), render: (r) => <Pill tone={r.a[3] > 0.5 ? 'red' : r.a[1] + r.a[2] > 0.5 ? 'amber' : 'green'}>{r.a[3] > 0.5 ? '90+ overdue' : r.a[1] + r.a[2] > 0.5 ? 'Overdue' : 'Within terms'}</Pill> },
  ];
  void db;
  return (
    <>
      <PageHeader crumb="Accounts / Outstanding & ageing" title="Outstanding & ageing" sub="Open bills by age, from the bill date · 30-day credit terms" />
      <KpiGrid min={180}>
        <Kpi size="md" label="0–30 days" value={lakh(sum(0))} note="within terms" tone="plain" />
        <Kpi size="md" label="31–60 days" value={lakh(sum(1))} note="slightly late" tone="plain" />
        <Kpi size="md" label="61–90 days" value={lakh(sum(2))} note="late" tone="plain" />
        <Kpi size="md" label="90+ days" value={lakh(sum(3))} note={`${rows.filter((r) => r.a[3] > 0.5).length} parties`} tone="red" />
      </KpiGrid>
      <DataTable rows={rows} cols={cols} rowKey={(r) => r.id} onRowClick={(r) => nav(`/accounts/ledger?party=${r.id}`)} exportName="Outstanding ageing" exportArea="Accounts" pdf search={(r) => D.partyName(r.id)}
        filters={[{ key: 't', label: 'All parties', options: [{ value: 'Stockist', label: 'Stockists' }, { value: 'Doctor', label: 'Doctors' }], test: (r, v) => r.type === v }]} />
    </>
  );
}

import { useNavigate } from 'react-router-dom';
import { useDB, useD } from '@/store';
import { DataTable, type Col } from '@/components/DataTable';
import { PageHeader, Pill, Button } from '@/components/ui';
import { fdate, rupee } from '@/lib/format';
import { collectionPlan } from './data';

export default function CollectionPriorities() {
  const db = useDB();
  const D = useD();
  const nav = useNavigate();
  const rows = collectionPlan(db, D);
  const phone = (id: string) => D.stockist.get(id)?.phone ?? D.doctor.get(id)?.phone ?? '';
  const cols: Col<(typeof rows)[number]>[] = [
    { key: 'r', header: '#', muted: true, value: (x) => rows.indexOf(x) + 1 },
    { key: 'p', header: 'Party', th: true, value: (x) => D.partyName(x.id), render: (x) => <div><div>{D.partyName(x.id)}</div><div className="text-xs font-normal text-ink-muted">{D.partyCity(x.id)} · {phone(x.id)}</div></div> },
    { key: '90', header: '90+ days', align: 'right', value: (x) => Math.round(x.a[3]), render: (x) => (x.a[3] > 0.5 ? <b className="text-red">{rupee(x.a[3])}</b> : '—') },
    { key: '60', header: '31–90 days', align: 'right', value: (x) => Math.round(x.a[1] + x.a[2]), render: (x) => (x.a[1] + x.a[2] > 0.5 ? rupee(x.a[1] + x.a[2]) : '—') },
    { key: 't', header: 'Total due', align: 'right', value: (x) => Math.round(x.total), render: (x) => rupee(x.total) },
    { key: 'l', header: 'Last payment', muted: true, value: (x) => (x.lastR ? `${fdate(x.lastR.date)} · ${rupee(x.lastR.amount)}` : 'None') },
    { key: 's', header: 'Priority', value: (x) => (x.a[3] > 0.5 ? 'Call today' : x.a[2] > 0.5 ? 'This week' : 'Reminder'), render: (x) => <Pill tone={x.a[3] > 0.5 ? 'red' : x.a[2] > 0.5 ? 'amber' : 'blue'}>{x.a[3] > 0.5 ? 'Call today' : x.a[2] > 0.5 ? 'This week' : 'Reminder'}</Pill> },
    { key: 'a', header: '', noExport: true, render: (x) => <Button size="sm" variant="secondary" onClick={(e) => { e.stopPropagation(); nav(`/accounts/receipts?new=1&party=${x.id}`); }}>Record receipt</Button> },
  ];
  return (
    <>
      <PageHeader crumb="Insights / Collection priorities" title="Collection priorities" sub="Who to call first: oldest and largest overdue amounts at the top" />
      <DataTable rows={rows} cols={cols} rowKey={(x) => x.id} onRowClick={(x) => nav(`/accounts/ledger?party=${x.id}`)} exportName="Collection priorities" exportArea="Accounts" pdf search={(x) => D.partyName(x.id)} />
    </>
  );
}

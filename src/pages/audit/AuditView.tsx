import * as React from 'react';
import { Lock } from 'lucide-react';
import { useDB } from '@/store';
import { useRange, inRange } from '@/lib/range';
import { DataTable, type Col } from '@/components/DataTable';
import { DateRangeControl } from '@/components/DateRange';
import { PageHeader, Pill, Avatar, Kpi, KpiGrid, Chips } from '@/components/ui';
import { fdateShort, ftime, num } from '@/lib/format';
import { AREA_TONE } from '../home/Activity';
import type { AuditEntry, AuditKind } from '@/data/types';

const AV: Record<string, string> = { Owner: '#0F766E', Accounts: '#6B46C1', Manager: '#0369A1', Billing: '#0F766E', Stores: '#B45309', MR: '#0369A1', System: '#475569' };

export default function AuditView({ kind, crumb, title, sub, showChange = true }: { kind?: AuditKind; crumb: string; title: string; sub: string; showChange?: boolean }) {
  const db = useDB();
  const r = useRange();
  const [area, setArea] = React.useState('all');
  const all = db.audit.filter((a) => inRange(a.ts, r.from, r.to) && (!kind || a.kind === kind));
  const rows = all.filter((a) => area === 'all' || a.area === area).slice().reverse();
  const multiDay = r.from !== r.to;
  const cols: Col<AuditEntry>[] = [
    { key: 't', header: 'Time', muted: true, value: (a) => `${fdateShort(a.ts)} ${ftime(a.ts)}`, render: (a) => <span className="whitespace-nowrap">{multiDay && <span className="block text-xs">{fdateShort(a.ts)}</span>}{ftime(a.ts)}</span> },
    { key: 'w', header: 'Who', th: true, value: (a) => `${a.who} (${a.role})`, render: (a) => <div className="flex items-center gap-2"><Avatar initials={a.initials} color={AV[a.role] ?? '#475569'} size={28} /><span>{a.who}{a.role !== 'Owner' && a.role !== 'System' ? <span className="font-normal text-ink-muted"> ({a.role})</span> : ''}</span></div> },
    { key: 'a', header: 'Area', value: (a) => a.area, render: (a) => <Pill tone={AREA_TONE[a.area]}>{a.area}</Pill> },
    { key: 'ac', header: 'Action', value: (a) => `${a.action} · ${a.target}`, render: (a) => <div><div className="font-semibold">{a.action}</div><div className="text-[13px] text-ink-muted">{a.target}</div></div> },
    ...(showChange ? [{ key: 'c', header: kind === 'change' ? 'Before → after' : 'Details', value: (a: AuditEntry) => (a.before !== undefined ? `${a.before} → ${a.after}` : a.change), render: (a: AuditEntry) => (a.before !== undefined ? <span><span className="text-red line-through decoration-red/40">{a.before}</span> → <b className="text-green">{a.after}</b>{a.change && !a.change.includes('→') ? <span className="block text-xs text-ink-muted">{a.change}</span> : null}</span> : <span className="text-ink-2">{a.change}</span>) }] : []),
  ];
  const people = new Set(all.map((a) => a.who)).size;
  const edits = all.filter((a) => /^Edited/.test(a.action)).length;
  const logins = all.filter((a) => a.kind === 'login');
  const cbo = logins.filter((a) => /CBO/.test(a.target)).length;
  const areas = [...new Set(all.map((a) => a.area))];
  return (
    <>
      <PageHeader crumb={crumb} title={title} sub={sub} right={<DateRangeControl />} />
      {!kind && (
        <KpiGrid min={190}>
          <Kpi label="Changes" value={num(all.filter((a) => a.kind !== 'login').length)} note={`by ${people} people`} tone="plain" />
          <Kpi label="Records edited" value={num(edits)} note="after creation" tone={edits ? 'amber' : 'green'} />
          <Kpi label="Records deleted" value="0" note="RxFlow never hard-deletes" tone="green" />
          <Kpi label="Sign-ins" value={num(logins.length)} note={`web ${logins.length - cbo} · CBO app ${cbo}`} tone="plain" />
        </KpiGrid>
      )}
      {areas.length > 1 && <Chips value={area} onChange={setArea} options={[{ value: 'all', label: 'All areas' }, ...areas.sort().map((a) => ({ value: a, label: a }))]} />}
      <DataTable rows={rows} cols={cols} rowKey={(a) => a.id} exportName={title} exportArea="Reports" pageSize={50} search={(a) => `${a.who} ${a.action} ${a.target} ${a.change}`} searchPlaceholder="Search person, action or record…"
        filters={[{ key: 'u', label: 'All users', options: [...new Set(all.map((a) => a.who))].sort().map((w) => ({ value: w, label: w })), test: (a, v) => a.who === v }]} emptyTitle="Nothing recorded in this period" emptySub="Try a longer date range." />
      <div className="flex items-center gap-2 text-[13px] text-ink-muted"><Lock size={14} /> The audit log is append-only: entries can't be edited or removed, not even by the owner.</div>
    </>
  );
}

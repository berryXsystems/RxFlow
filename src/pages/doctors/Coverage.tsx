import { useNavigate } from 'react-router-dom';
import { useDB, useD } from '@/store';
import { DataTable, type Col } from '@/components/DataTable';
import { PageHeader, Kpi, KpiGrid, Progress, Section, Pill } from '@/components/ui';
import { fdate } from '@/lib/format';
import { mrName } from '@/lib/biz';
import { ageDays } from '@/store/derive';
import type { Doctor } from '@/data/types';

const FREQ = { A: 4, B: 2, C: 1 } as const;

export default function Coverage() {
  const db = useDB();
  const D = useD();
  const nav = useNavigate();
  const docs = db.doctors.filter((d) => d.status === 'approved');
  const visitsMonth = new Map<string, number>();
  for (const v of db.visits) if (v.date >= '2026-12-01') visitsMonth.set(v.doctorId, (visitsMonth.get(v.doctorId) ?? 0) + 1);
  const since = (d: Doctor) => { const l = D.lastVisit.get(d.id); return l ? ageDays(l) : 999; };
  const rows = db.mrs.filter((m) => m.status === 'active').map((m) => {
    const mine = docs.filter((d) => d.mrId === m.id);
    const covered = mine.filter((d) => (visitsMonth.get(d.id) ?? 0) > 0).length;
    const onFreq = mine.filter((d) => (visitsMonth.get(d.id) ?? 0) >= Math.ceil((FREQ[d.cls] * 13) / 31)).length;
    return { m, total: mine.length, covered, onFreq, missed: mine.filter((d) => since(d) > 30).length };
  });
  const cols: Col<(typeof rows)[number]>[] = [
    { key: 'm', header: 'MR', th: true, value: (r) => r.m.name, render: (r) => <div><div>{r.m.name}</div><div className="text-xs font-normal text-ink-muted">{r.m.hq}</div></div> },
    { key: 't', header: 'Doctors', align: 'right', value: (r) => r.total },
    { key: 'c', header: 'Met this month', value: (r) => (r.total ? Math.round((r.covered / r.total) * 100) : 0), render: (r) => <div className="flex min-w-[140px] items-center gap-2"><Progress value={r.total ? (r.covered / r.total) * 100 : 0} /><span className="text-[13px] font-semibold">{r.covered}/{r.total}</span></div> },
    { key: 'f', header: 'On call frequency', align: 'right', value: (r) => r.onFreq },
    { key: 'x', header: 'Not visited 30+ days', align: 'right', value: (r) => r.missed, render: (r) => (r.missed ? <b className="text-amber">{r.missed}</b> : '—') },
  ];
  const missed = docs.filter((d) => since(d) > 30).sort((a, b) => since(b) - since(a));
  const metAll = docs.filter((d) => (visitsMonth.get(d.id) ?? 0) > 0).length;
  return (
    <>
      <PageHeader crumb="Doctors / Coverage" title="Doctor coverage" sub="Are MRs meeting their doctors often enough? Class A 4×, B 2×, C 1× a month." />
      <KpiGrid min={200}>
        <Kpi size="md" label="Met this month" value={`${Math.round((metAll / docs.length) * 100)}%`} note={`${metAll} of ${docs.length} doctors`} tone="green" />
        <Kpi size="md" label="Not visited 30+ days" value={String(missed.length)} note="need a visit" tone={missed.length ? 'amber' : 'green'} onClick={() => nav('/insights')} />
        <Kpi size="md" label="Visits this month" value={String([...visitsMonth.values()].reduce((a, b) => a + b, 0))} note="1–13 Dec" tone="plain" />
      </KpiGrid>
      <DataTable title="Coverage by MR" rows={rows} cols={cols} rowKey={(r) => r.m.id} exportName="Doctor coverage by MR" exportArea="Doctors" />
      {missed.length > 0 && (
        <Section title="Not visited in 30+ days">
          <div className="flex flex-col divide-y divide-line-soft text-sm">
            {missed.slice(0, 12).map((d) => <button type="button" key={d.id} onClick={() => nav(`/doctors?open=${d.id}`)} className="flex items-center justify-between py-2.5 text-left hover:text-teal"><span>{d.name}<span className="block text-xs text-ink-muted">{d.speciality} · {mrName(D, d.mrId)}</span></span><Pill tone="amber">{D.lastVisit.get(d.id) ? `last ${fdate(D.lastVisit.get(d.id)!)}` : 'never visited'}</Pill></button>)}
          </div>
        </Section>
      )}
    </>
  );
}

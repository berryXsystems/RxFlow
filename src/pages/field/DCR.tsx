import { useDB, useD } from '@/store';
import { useRange, inRange } from '@/lib/range';
import { DataTable, type Col } from '@/components/DataTable';
import { DateRangeControl } from '@/components/DateRange';
import { PageHeader, Pill } from '@/components/ui';
import { fdatetime } from '@/lib/format';
import { mrName, HQ_OPTS } from '@/lib/biz';
import { OUTCOME } from '../doctors/Directory';
import type { Visit } from '@/data/types';

export default function DCR() {
  const db = useDB();
  const D = useD();
  const r = useRange();
  const rows = db.visits.filter((v) => inRange(v.date, r.from, r.to)).slice().reverse();
  const cols: Col<Visit>[] = [
    { key: 'd', header: 'When', muted: true, value: (v) => fdatetime(v.date) },
    { key: 'm', header: 'MR', th: true, value: (v) => mrName(D, v.mrId) },
    { key: 'doc', header: 'Doctor', value: (v) => D.doctor.get(v.doctorId)?.name ?? '', render: (v) => <div><div>{D.doctor.get(v.doctorId)?.name}</div><div className="text-xs text-ink-muted">{D.doctor.get(v.doctorId)?.speciality} · {D.doctor.get(v.doctorId)?.area}</div></div> },
    { key: 'o', header: 'Outcome', value: (v) => OUTCOME[v.outcome].l, render: (v) => <Pill tone={OUTCOME[v.outcome].t}>{OUTCOME[v.outcome].l}</Pill> },
    { key: 'p', header: 'Planned', value: (v) => (v.planned ? 'Yes' : 'No'), render: (v) => (v.planned ? 'Yes' : <span className="text-ink-muted">Unplanned</span>) },
    { key: 'n', header: 'Notes', muted: true, value: (v) => [v.gift, v.photo ? 'photo' : '', v.note].filter(Boolean).join(' · ') },
    { key: 's', header: 'Sync', value: (v) => (v.synced ? 'Synced' : 'Offline'), render: (v) => (v.synced ? <span className="text-ink-muted">Synced</span> : <Pill tone="amber">Waiting to sync</Pill>) },
  ];
  return (
    <>
      <PageHeader crumb="Field Force / DCR & visits" title="DCR & visits" sub={`Daily call reports from the CBO app · ${rows.length.toLocaleString('en-IN')} visits in this period`} right={<DateRangeControl />} />
      <DataTable rows={rows} cols={cols} rowKey={(v) => v.id} exportName="DCR and visits" exportArea="Field" search={(v) => `${mrName(D, v.mrId)} ${D.doctor.get(v.doctorId)?.name}`} searchPlaceholder="Search MR or doctor…" pageSize={50}
        filters={[
          { key: 'mr', label: 'All MRs', options: db.mrs.map((m) => ({ value: m.id, label: m.name })), test: (v, x) => v.mrId === x },
          { key: 'hq', label: 'All HQs', options: HQ_OPTS, test: (v, x) => D.mr.get(v.mrId)?.hq === x },
          { key: 'o', label: 'All outcomes', options: Object.entries(OUTCOME).map(([k, o]) => ({ value: k, label: o.l })), test: (v, x) => v.outcome === x },
        ]} />
    </>
  );
}

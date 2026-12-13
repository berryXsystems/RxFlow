import { useNavigate } from 'react-router-dom';
import { useDB, useD } from '@/store';
import { DataTable, type Col } from '@/components/DataTable';
import { PageHeader, Pill, Drawer, DL, Stat, Button } from '@/components/ui';
import { fdate, fdatetime, rupee } from '@/lib/format';
import { mrName, HQ_OPTS } from '@/lib/biz';
import { ageDays } from '@/store/derive';
import { useOpenParam } from '@/lib/hooks';
import { useDoctorSales } from './useDoctorSales';
import type { Doctor } from '@/data/types';

export const OUTCOME = { sale: { l: 'Sale', t: 'green' }, nosale: { l: 'No sale', t: 'slate' }, gift: { l: 'Gift', t: 'violet' }, visit: { l: 'Visit', t: 'blue' } } as const;

export default function Directory() {
  const db = useDB();
  const D = useD();
  const nav = useNavigate();
  const [open, setOpen] = useOpenParam();
  const docs = db.doctors.filter((d) => d.status === 'approved');
  const sales = useDoctorSales('2026-11-14', '2026-12-13');
  const lv = (d: Doctor) => D.lastVisit.get(d.id);
  const since = (d: Doctor) => (lv(d) ? ageDays(lv(d)!) : 999);
  const cols: Col<Doctor>[] = [
    { key: 'n', header: 'Doctor', th: true, value: (d) => d.name, render: (d) => <div><div>{d.name}</div><div className="text-xs font-normal text-ink-muted">{d.speciality}</div></div> },
    { key: 'c', header: 'Class', value: (d) => d.cls, render: (d) => <Pill tone={d.cls === 'A' ? 'teal' : d.cls === 'B' ? 'blue' : 'slate'}>{d.cls}</Pill> },
    { key: 'a', header: 'Area', muted: true, value: (d) => `${d.area}, ${d.hq}` },
    { key: 'mr', header: 'MR', value: (d) => mrName(D, d.mrId) },
    { key: 'lv', header: 'Last visit', value: (d) => (lv(d) ? fdate(lv(d)!) : 'Never'), render: (d) => <span className={since(d) > 30 ? 'font-semibold text-amber' : ''}>{lv(d) ? `${fdate(lv(d)!)}${since(d) > 30 ? ` · ${since(d)}d` : ''}` : 'Never'}</span> },
    { key: 's', header: 'Sales, 30 days', align: 'right', value: (d) => Math.round((sales.get(d.id)?.via ?? 0) + (sales.get(d.id)?.direct ?? 0)), render: (d) => <b>{rupee((sales.get(d.id)?.via ?? 0) + (sales.get(d.id)?.direct ?? 0))}</b> },
  ];
  const d = open ? D.doctor.get(open) : undefined;
  const visits = d ? db.visits.filter((v) => v.doctorId === d.id).slice(-6).reverse() : [];
  return (
    <>
      <PageHeader crumb="Doctors / Directory" title="Doctor directory" sub={`${docs.length} approved doctors across 5 HQs`} />
      <DataTable rows={docs} cols={cols} rowKey={(x) => x.id} onRowClick={(x) => setOpen(x.id)} exportName="Doctor directory" exportArea="Doctors" pdf search={(x) => `${x.name} ${x.speciality} ${x.area}`} searchPlaceholder="Search doctor, speciality or area…"
        filters={[
          { key: 'hq', label: 'All HQs', options: HQ_OPTS, test: (x, v) => x.hq === v },
          { key: 'sp', label: 'All specialities', options: [...new Set(docs.map((x) => x.speciality))].sort().map((s) => ({ value: s, label: s })), test: (x, v) => x.speciality === v },
          { key: 'mr', label: 'All MRs', options: db.mrs.map((m) => ({ value: m.id, label: m.name })), test: (x, v) => x.mrId === v },
          { key: 'c', label: 'All classes', options: ['A', 'B', 'C'].map((c) => ({ value: c, label: `Class ${c}` })), test: (x, v) => x.cls === v },
        ]} />
      <Drawer open={!!d} onOpenChange={(v) => !v && setOpen(null)} title={d?.name ?? ''} sub={d ? `${d.speciality} · ${d.area}, ${d.hq}` : ''} footer={d && <Button variant="secondary" onClick={() => nav(`/doctors/sales?open=${d.id}`)}>Doctor-wise sales</Button>}>
        {d && (
          <div className="flex flex-col gap-5">
            <div className="grid grid-cols-2 gap-3"><Stat label="Via stockist, 30d" value={rupee(sales.get(d.id)?.via ?? 0)} /><Stat label="Direct from HQ, 30d" value={rupee(sales.get(d.id)?.direct ?? 0)} /></div>
            <DL rows={[['MR', mrName(D, d.mrId)], ['Class', d.cls], ['Phone', d.phone], ['Added', `${fdate(d.addedOn)} by ${d.addedBy}`]]} />
            <div>
              <div className="mb-2 text-xs font-bold uppercase tracking-wide text-ink-muted">Recent visits</div>
              <div className="flex flex-col divide-y divide-line-soft text-sm">{visits.map((v) => <div key={v.id} className="flex items-center justify-between py-2"><span>{fdatetime(v.date)}<span className="block text-xs text-ink-muted">{mrName(D, v.mrId)}{v.gift ? ` · ${v.gift}` : ''}</span></span><Pill tone={OUTCOME[v.outcome].t}>{OUTCOME[v.outcome].l}</Pill></div>)}{!visits.length && <div className="py-2 text-ink-muted">No visits yet.</div>}</div>
            </div>
          </div>
        )}
      </Drawer>
    </>
  );
}

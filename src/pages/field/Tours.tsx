import * as React from 'react';
import { useSearchParams } from 'react-router-dom';
import { format, parseISO, addDays } from 'date-fns';
import { toast } from 'sonner';
import { useDB, useD, useDispatch } from '@/store';
import { DataTable, type Col } from '@/components/DataTable';
import { PageHeader, Pill, Button, Modal, Field, Select, Drawer, DL } from '@/components/ui';
import { fdate } from '@/lib/format';
import { mrName } from '@/lib/biz';
import { useOpenParam } from '@/lib/hooks';
import type { TourPlan } from '@/data/types';

export default function Tours() {
  const db = useDB();
  const D = useD();
  const dispatch = useDispatch();
  const [sp, setSp] = useSearchParams();
  const [open, setOpen] = React.useState(sp.get('new') === '1');
  const [openId, setOpenId] = useOpenParam();
  const [mrId, setMrId] = React.useState('mr1');
  const [date, setDate] = React.useState('2026-12-21');
  const docs = db.doctors.filter((d) => d.status === 'approved' && d.mrId === mrId);
  const [pick, setPick] = React.useState<string[]>([]);
  React.useEffect(() => setPick(docs.slice(0, 8).map((d) => d.id)), [mrId]); // eslint-disable-line react-hooks/exhaustive-deps
  const rows = db.tours.slice().sort((a, b) => (a.date === b.date ? a.mrId.localeCompare(b.mrId) : b.date.localeCompare(a.date)));
  const tone = { Approved: 'green', Submitted: 'amber', Draft: 'slate' } as const;
  const cols: Col<TourPlan>[] = [
    { key: 'd', header: 'Date', th: true, value: (t) => fdate(t.date), render: (t) => <span>{format(parseISO(t.date), 'EEE')}, {fdate(t.date)}</span> },
    { key: 'm', header: 'MR', value: (t) => mrName(D, t.mrId) },
    { key: 'a', header: 'Area', muted: true, value: (t) => t.area },
    { key: 'n', header: 'Doctors planned', align: 'right', value: (t) => t.doctorIds.length },
    { key: 'v', header: 'Visited', align: 'right', value: (t) => (t.date <= '2026-12-13' ? db.visits.filter((v) => v.mrId === t.mrId && v.date.startsWith(t.date)).length : ''), render: (t) => (t.date <= '2026-12-13' ? db.visits.filter((v) => v.mrId === t.mrId && v.date.startsWith(t.date)).length : <span className="text-ink-muted">—</span>) },
    { key: 's', header: 'Status', value: (t) => t.status, render: (t) => <Pill tone={tone[t.status]}>{t.status}</Pill> },
    { key: 'x', header: '', noExport: true, render: (t) => (t.status === 'Submitted' ? <Button size="sm" variant="secondary" onClick={(e) => { e.stopPropagation(); dispatch('approveTour', { id: t.id }); toast.success('Tour plan approved', { description: `${mrName(D, t.mrId)} · ${fdate(t.date)}` }); }}>Approve</Button> : null) },
  ];
  const close = () => { setOpen(false); sp.delete('new'); setSp(sp, { replace: true }); };
  const save = () => {
    dispatch('tourPlan', { mrId, date, doctorIds: pick });
    toast.success('Tour plan saved', { description: `${mrName(D, mrId)} · ${pick.length} doctors on ${fdate(date)}` });
    close();
  };
  const t = openId ? db.tours.find((x) => x.id === openId) : undefined;
  const submitted = rows.filter((x) => x.status === 'Submitted');
  return (
    <>
      <PageHeader crumb="Field Force / Tour plans" title="Tour plans" sub="Who visits whom, and when · MRs submit from CBO, managers approve"
        right={submitted.length > 0 && <Button variant="secondary" onClick={() => { submitted.forEach((x) => dispatch('approveTour', { id: x.id })); toast.success(`${submitted.length} tour plans approved`); }}>Approve all {submitted.length}</Button>} />
      <DataTable rows={rows} cols={cols} rowKey={(x) => x.id} onRowClick={(x) => setOpenId(x.id)} exportName="Tour plans" exportArea="Field" search={(x) => `${mrName(D, x.mrId)} ${x.area}`}
        filters={[
          { key: 'mr', label: 'All MRs', options: db.mrs.map((m) => ({ value: m.id, label: m.name })), test: (x, v) => x.mrId === v },
          { key: 's', label: 'All statuses', options: ['Approved', 'Submitted', 'Draft'].map((v) => ({ value: v, label: v })), test: (x, v) => x.status === v },
          { key: 'w', label: 'All dates', options: [{ value: 'up', label: 'Upcoming' }, { value: 'past', label: 'Past' }], test: (x, v) => (v === 'up' ? x.date > '2026-12-13' : x.date <= '2026-12-13') },
        ]} />
      <Drawer open={!!t} onOpenChange={(v) => !v && setOpenId(null)} title={t ? `${mrName(D, t.mrId)} · ${fdate(t.date)}` : ''} sub={t?.area}>
        {t && (
          <div className="flex flex-col gap-4">
            <DL rows={[['Status', t.status], ['Doctors planned', String(t.doctorIds.length)]]} />
            <div className="flex flex-col divide-y divide-line-soft text-sm">{t.doctorIds.map((id) => { const d = D.doctor.get(id); const met = db.visits.some((v) => v.doctorId === id && v.date.startsWith(t.date)); return <div key={id} className="flex items-center justify-between py-2"><span>{d?.name}<span className="block text-xs text-ink-muted">{d?.speciality} · {d?.area}</span></span>{t.date <= '2026-12-13' && <Pill tone={met ? 'green' : 'slate'}>{met ? 'Visited' : 'Missed'}</Pill>}</div>; })}</div>
          </div>
        )}
      </Drawer>
      <Modal open={open} onOpenChange={(v) => (v ? setOpen(true) : close())} title="New tour plan" footer={<><Button variant="secondary" onClick={close}>Cancel</Button><Button disabled={!pick.length} onClick={save}>Save plan · {pick.length} doctors</Button></>}>
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label="MR"><Select value={mrId} onChange={setMrId} options={db.mrs.filter((m) => m.status === 'active').map((m) => ({ value: m.id, label: `${m.name} · ${m.hq}` }))} /></Field>
            <Field label="Date"><Select value={date} onChange={setDate} options={Array.from({ length: 14 }, (_, i) => format(addDays(new Date(2026, 11, 14), i), 'yyyy-MM-dd')).filter((x) => parseISO(x).getDay() !== 0).map((x) => ({ value: x, label: format(parseISO(x), 'EEE, d MMM yyyy') }))} /></Field>
          </div>
          <div className="max-h-64 overflow-y-auto rounded-xl border border-line">
            {docs.map((d) => (
              <label key={d.id} className="flex cursor-pointer items-center gap-3 border-b border-line-soft px-3 py-2 text-sm last:border-0 hover:bg-page">
                <input type="checkbox" className="accent-teal" checked={pick.includes(d.id)} onChange={(e) => setPick(e.target.checked ? [...pick, d.id] : pick.filter((x) => x !== d.id))} />
                <span className="flex-1">{d.name}<span className="block text-xs text-ink-muted">{d.speciality} · {d.area} · class {d.cls}</span></span>
              </label>
            ))}
          </div>
        </div>
      </Modal>
    </>
  );
}

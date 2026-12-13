import { toast } from 'sonner';
import { useDB, useDispatch } from '@/store';
import { PageHeader, Pill, Button } from '@/components/ui';
import { fdate } from '@/lib/format';
import { REPORT } from './registry';
import { useNavigate } from 'react-router-dom';

export default function Scheduled() {
  const db = useDB();
  const dispatch = useDispatch();
  const nav = useNavigate();
  return (
    <>
      <PageHeader crumb="Reports / Scheduled reports" title="Scheduled reports" sub="Reports that arrive in the inbox on their own" right={<Button onClick={() => nav('/reports')}>+ Schedule a report</Button>} />
      <div className="flex flex-col gap-3">
        {db.scheduled.map((s) => {
          const r = REPORT.get(s.reportId);
          return (
            <div key={s.id} className={`cd flex flex-wrap items-center gap-4 p-5 ${s.active ? '' : 'opacity-70'}`}>
              <div className="min-w-[220px] flex-1">
                <div className="font-display text-[16px] font-semibold">{r?.name ?? s.reportId}</div>
                <div className="text-[13px] text-ink-muted">{s.every} · {s.format} · to {s.to}</div>
              </div>
              <div className="text-[13px] text-ink-muted">{s.active ? <>Next: <b className="text-ink">{fdate(s.next)}</b></> : 'Paused'}</div>
              <Pill tone={s.active ? 'green' : 'slate'}>{s.active ? 'Active' : 'Paused'}</Pill>
              <button type="button" role="switch" aria-checked={s.active} aria-label={`${s.active ? 'Pause' : 'Resume'} ${r?.name}`} onClick={() => { dispatch('toggleSchedule', { id: s.id }); toast.success(s.active ? 'Schedule paused' : 'Schedule resumed', { description: r?.name }); }}
                className={`relative h-6 w-11 rounded-full transition ${s.active ? 'bg-teal' : 'bg-[#CBD5E1]'}`}><span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${s.active ? 'left-[22px]' : 'left-0.5'}`} /></button>
            </div>
          );
        })}
      </div>
    </>
  );
}

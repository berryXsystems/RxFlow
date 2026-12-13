import * as React from 'react';
import { Link } from 'react-router-dom';
import { useDB, useD } from '@/store';
import { BerryBadge } from '@/components/brand';
import { CBO } from './CBO';

function useIsPhone() {
  const q = '(max-width: 760px)';
  const [m, setM] = React.useState(() => window.matchMedia(q).matches);
  React.useEffect(() => { const mq = window.matchMedia(q); const f = () => setM(mq.matches); mq.addEventListener('change', f); return () => mq.removeEventListener('change', f); }, []);
  return m;
}

function Frame({ children, caption, sub }: { children: React.ReactNode; caption: string; sub: string }) {
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="h-[620px] w-[320px] overflow-hidden rounded-[44px] border-[10px] border-ink shadow-phone">{children}</div>
      <div className="font-bold">{caption}</div><div className="-mt-2 text-sm text-[#4A5B6A]">{sub}</div>
    </div>
  );
}

export default function MRApp() {
  const db = useDB();
  const D = useD();
  const phone = useIsPhone();
  const [mrId, setMrId] = React.useState('mr1');
  const [offline, setOffline] = React.useState(false);
  const plan = db.tours.find((t) => t.mrId === mrId && t.date === '2026-12-13');
  const next = plan?.doctorIds.find((id) => !db.visits.some((v) => v.doctorId === id && v.date.startsWith('2026-12-13'))) ?? plan?.doctorIds[0] ?? db.doctors.find((d) => d.mrId === mrId)!.id;
  React.useEffect(() => { document.title = 'CBO, the MR app · RxFlow'; }, []);
  if (phone) {
    return (
      <div className="flex h-[100dvh] flex-col">
        <div className="flex items-center justify-between bg-teal-ribbon px-3 py-1.5 text-[11px] text-mint"><Link to="/field" className="font-semibold text-mint">← RxFlow</Link><span>Demo · {D.mr.get(mrId)?.name}</span></div>
        <div className="min-h-0 flex-1"><CBO mrId={mrId} initial={{ k: 'plan' }} offline={offline} setOffline={setOffline} /></div>
      </div>
    );
  }
  return (
    <div className="min-h-screen bg-[#EAF3F2] px-8 py-7 text-ink lg:px-16">
      <div className="mx-auto flex max-w-[1312px] flex-col gap-[26px]">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Link to="/field" className="text-sm font-semibold text-teal">← Back to Field Force</Link>
            <h1 className="font-display mt-2 text-[34px] font-bold tracking-[-1px]">CBO, the MR app</h1>
            <div className="mt-1.5 text-base text-[#4A5B6A]">Everything an MR logs here lands in RxFlow instantly, even when they log it offline</div>
          </div>
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-sm text-ink-muted">Viewing as
              <select aria-label="MR" value={mrId} onChange={(e) => setMrId(e.target.value)} className="rounded-lg border border-line bg-white px-2 py-1.5 text-sm font-semibold text-ink">{db.mrs.filter((m) => m.status === 'active').map((m) => <option key={m.id} value={m.id}>{m.name} · {m.hq}</option>)}</select>
            </label>
            <BerryBadge size="md" />
          </div>
        </div>
        <div className="flex flex-wrap justify-center gap-14" key={mrId}>
          <Frame caption="1 · Today's plan" sub="Set by the manager in RxFlow"><CBO mrId={mrId} initial={{ k: 'plan' }} offline={offline} setOffline={setOffline} /></Frame>
          <Frame caption="2 · Log a sale" sub="Same PTS / PTR and discount as the web app"><CBO mrId={mrId} initial={{ k: 'sale', doctorId: next, preset: true }} offline={offline} setOffline={setOffline} /></Frame>
          <Frame caption="3 · My sales & new doctors" sub="Targets, approvals and offline sync"><CBO mrId={mrId} initial={{ k: 'month' }} offline={offline} setOffline={setOffline} /></Frame>
        </div>
        <div className="text-center text-[13px] text-ink-muted">Tip: tap “Synced” in a phone header to go offline, log a visit, then come back online to watch it sync.</div>
      </div>
    </div>
  );
}

import * as React from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { toast } from 'sonner';
import { useDB, useDispatch } from '@/store';
import { DateRangeControl } from '@/components/DateRange';
import { PageHeader, Modal, Field, Select, Button, Input } from '@/components/ui';
import { cn } from '@/lib/utils';
import { fdate } from '@/lib/format';
import { REPORTS, REPORT, type Cat, type Report } from './registry';
import { ReportPreview } from './Preview';

const CAT_TONE: Record<Cat, string> = { Sales: 'bg-mint-soft text-teal', Stock: 'bg-amber-soft text-amber', Stockists: 'bg-green-soft text-green', Field: 'bg-blue-soft text-blue', Doctors: 'bg-blue-soft text-blue', Accounts: 'bg-violet-soft text-violet' };
const CAT_LABEL: Record<Cat, string> = { Sales: 'Sales', Stock: 'Stock', Stockists: 'Stockists', Field: 'Field', Doctors: 'Doctors', Accounts: 'Accounts & GST' };
const MOST = ['mr-sales', 'product-sales', 'expiry', 'statement', 'ageing', 'gst'];

export function ScheduleModal({ report, open, onOpenChange }: { report: Report; open: boolean; onOpenChange: (v: boolean) => void }) {
  const dispatch = useDispatch();
  const [every, setEvery] = React.useState('Every Monday, 8:00 AM');
  const [fmt, setFmt] = React.useState<'Excel' | 'PDF'>('Excel');
  const [to, setTo] = React.useState('admin@, vikas@');
  return (
    <Modal open={open} onOpenChange={onOpenChange} title={`Schedule · ${report.name}`} sub="RxFlow emails it on time, every time. (Demo: nothing is actually sent.)"
      footer={<><Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button><Button onClick={() => { dispatch('schedule', { reportId: report.id, every, to, format: fmt }); toast.success('Report scheduled', { description: `${report.name} · ${every}` }); onOpenChange(false); }}>Schedule</Button></>}>
      <div className="flex flex-col gap-4">
        <Field label="How often"><Select value={every} onChange={setEvery} options={['Daily, 9:00 PM', 'Every Monday, 8:00 AM', 'Every Friday, 6:00 PM', '1st of every month'].map((x) => ({ value: x, label: x }))} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Format"><Select value={fmt} onChange={(v) => setFmt(v as 'Excel' | 'PDF')} options={[{ value: 'Excel', label: 'Excel' }, { value: 'PDF', label: 'PDF' }]} /></Field>
          <Field label="Send to"><Input value={to} onChange={(e) => setTo(e.target.value)} /></Field>
        </div>
      </div>
    </Modal>
  );
}

export function ReportCard({ r, active, onClick, note }: { r: Report; active?: boolean; onClick: () => void; note?: string }) {
  return (
    <button type="button" onClick={onClick} className={cn('cd flex flex-col items-start gap-1.5 p-[18px] text-left', active && 'ring-2 ring-teal')}>
      <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-bold', CAT_TONE[r.cat])}>{CAT_LABEL[r.cat]}</span>
      <span className="font-display mt-1 text-[16px] font-semibold">{r.name}</span>
      <span className="text-[13px] text-ink-muted">{r.desc}</span>
      {note && <span className="mt-1 text-xs font-semibold text-teal">{note}</span>}
    </button>
  );
}

export function useReportNotes() {
  const db = useDB();
  return (id: string) => {
    const sc = db.scheduled.find((s) => s.reportId === id && s.active);
    if (sc) return `Scheduled · ${sc.every.split(',')[0]!.toLowerCase()}`;
    const ex = db.audit.filter((a) => a.kind === 'export' && a.target === REPORT.get(id)?.name).slice(-1)[0];
    return ex ? `Last export ${fdate(ex.ts)}` : undefined;
  };
}

export default function Library({ cat }: { cat?: Cat }) {
  const [sp, setSp] = useSearchParams();
  const [q, setQ] = React.useState('');
  const note = useReportNotes();
  const list = REPORTS.filter((r) => (!cat || r.cat === cat) && (!q || `${r.name} ${r.desc} ${r.cat}`.toLowerCase().includes(q.toLowerCase())));
  const sel = REPORT.get(sp.get('r') ?? '') ?? (cat ? list[0] : REPORT.get('mr-sales'))!;
  const pick = (id: string) => { sp.set('r', id); setSp(sp, { replace: true }); };
  const [sched, setSched] = React.useState(false);
  const cats = [...new Set(list.map((r) => r.cat))];
  return (
    <>
      <PageHeader crumb={cat ? `Reports / ${CAT_LABEL[cat]}` : 'Reports / Library'} title={cat ? `${CAT_LABEL[cat]} reports` : 'Report library'} sub={cat ? `${list.length} ready-made reports · export to Excel or PDF` : `${REPORTS.length} ready-made reports · export any of them to Excel or PDF`} right={<DateRangeControl />} />
      {!cat && (
        <label className="flex items-center gap-2.5 rounded-[14px] border border-line bg-white px-4 py-3">
          <Search size={18} className="text-ink-muted" />
          <input aria-label="Search reports" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search reports, e.g. doctor-wise sales, expiry, GST…" className="flex-1 bg-transparent text-[15px] outline-none" />
        </label>
      )}
      {!cat && !q && (
        <div>
          <h2 className="font-display mb-3 text-lg font-semibold">Most used</h2>
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">{MOST.map((id) => <ReportCard key={id} r={REPORT.get(id)!} active={sel.id === id} onClick={() => pick(id)} note={note(id)} />)}</div>
        </div>
      )}
      {sel && <ReportPreview report={sel} onSchedule={() => setSched(true)} />}
      {(cat || q) ? (
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">{list.map((r) => <ReportCard key={r.id} r={r} active={sel.id === r.id} onClick={() => pick(r.id)} note={note(r.id)} />)}</div>
      ) : (
        cats.map((c) => (
          <div key={c}>
            <h2 className="font-display mb-3 text-lg font-semibold">{CAT_LABEL[c]}</h2>
            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">{list.filter((r) => r.cat === c).map((r) => <ReportCard key={r.id} r={r} active={sel.id === r.id} onClick={() => { pick(r.id); window.scrollTo({ top: 0, behavior: 'smooth' }); }} note={note(r.id)} />)}</div>
          </div>
        ))
      )}
      {!list.length && <div className="cd p-8 text-center text-ink-muted">No report matches “{q}”. Try the custom report builder.</div>}
      {sel && <ScheduleModal report={sel} open={sched} onOpenChange={setSched} />}
    </>
  );
}

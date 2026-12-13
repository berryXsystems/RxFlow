import { useNavigate } from 'react-router-dom';
import { Smartphone } from 'lucide-react';
import { useDB, useD } from '@/store';
import { useRange, inRange } from '@/lib/range';
import { DateRangeControl } from '@/components/DateRange';
import { DataTable, type Col } from '@/components/DataTable';
import { PageHeader, Kpi, KpiGrid, Section, Progress, Pill } from '@/components/ui';
import { lakh, num, rupee, delta } from '@/lib/format';
import { TODAY_ISO } from '@/lib/clock';
import type { HQ } from '@/data/types';

const PINS: Record<HQ, { x: number; y: number; lx: number; ly: number }> = {
  Lucknow: { x: 190, y: 95, lx: 202, ly: 92 }, Kanpur: { x: 140, y: 120, lx: 70, ly: 140 }, Varanasi: { x: 300, y: 150, lx: 312, ly: 154 },
  Prayagraj: { x: 245, y: 165, lx: 196, ly: 188 }, Gorakhpur: { x: 330, y: 85, lx: 290, ly: 70 },
};

export default function FieldLive() {
  const db = useDB();
  const D = useD();
  const r = useRange();
  const nav = useNavigate();
  const vis = db.visits.filter((v) => inRange(v.date, r.from, r.to));
  const prevVis = db.visits.filter((v) => inRange(v.date, r.prevFrom, r.prevTo));
  const sec = db.secondary.filter((s) => inRange(s.date, r.from, r.to));
  const ords = db.orders.filter((o) => o.source === 'cbo' && inRange(o.date, r.from, r.to));
  const logged = sec.reduce((a, s) => a + s.value, 0) + ords.reduce((a, o) => a + o.value, 0);
  const prevLogged = db.secondary.filter((s) => inRange(s.date, r.prevFrom, r.prevTo)).reduce((a, s) => a + s.value, 0) + db.orders.filter((o) => o.source === 'cbo' && inRange(o.date, r.prevFrom, r.prevTo)).reduce((a, o) => a + o.value, 0);
  const planned = db.tours.filter((t) => inRange(t.date, r.from, r.to)).reduce((a, t) => a + t.doctorIds.length, 0);
  const activeIds = new Set(vis.map((v) => v.mrId));
  const notStarted = db.mrs.filter((m) => m.status === 'not-started').length;
  const outc = { sale: 0, visit: 0, gift: 0, nosale: 0 };
  vis.forEach((v) => outc[v.outcome]++);
  const today = db.visits.filter((v) => v.date.startsWith(TODAY_ISO));
  const todayHQ = new Map<HQ, number>();
  db.mrs.forEach((m) => { if (today.some((v) => v.mrId === m.id)) todayHQ.set(m.hq, (todayHQ.get(m.hq) ?? 0) + 1); });
  const rows = db.mrs.map((m) => {
    const tv = today.filter((v) => v.mrId === m.id).length;
    const plan = db.tours.find((t) => t.mrId === m.id && t.date === TODAY_ISO)?.doctorIds.length ?? 0;
    const sales = db.secondary.filter((s) => s.mrId === m.id && s.date.startsWith(TODAY_ISO)).reduce((a, s) => a + s.value, 0) + db.orders.filter((o) => o.mrId === m.id && o.date.startsWith(TODAY_ISO)).reduce((a, o) => a + o.value, 0);
    return { m, tv, plan, sales, pct: D.mrMonth.get(m.id)?.pct ?? 0 };
  }).sort((a, b) => (a.m.status === b.m.status ? b.sales - a.sales : a.m.status === 'active' ? -1 : 1));
  const cols: Col<(typeof rows)[number]>[] = [
    { key: 'm', header: 'MR', th: true, value: (x) => x.m.name },
    { key: 'h', header: 'HQ', muted: true, value: (x) => x.m.hq },
    { key: 'v', header: 'Visits done', value: (x) => `${x.tv} / ${x.plan}`, render: (x) => (x.m.status === 'not-started' ? <Pill tone="red">Not started</Pill> : x.tv === 0 ? <Pill tone="amber">No visits yet</Pill> : `${x.tv} / ${Math.max(x.plan, x.tv)}`) },
    { key: 's', header: 'Sales today', align: 'right', value: (x) => Math.round(x.sales), render: (x) => (x.sales ? <b>{rupee(x.sales)}</b> : <span className="text-ink-muted">—</span>) },
    { key: 't', header: 'Month target', value: (x) => Math.round(x.pct), render: (x) => (x.m.status === 'not-started' ? <span className="text-[13px] text-ink-muted">{Math.round(x.pct)}%</span> : <div className="flex min-w-[140px] items-center gap-2"><Progress value={x.pct} /><span className="text-[13px] font-semibold">{Math.round(x.pct)}%</span></div>) },
  ];
  const total = vis.length || 1;
  const d = delta(logged, prevLogged);
  return (
    <>
      <PageHeader crumb="Field Force / Live today" title="What are my MRs doing today?" sub={`${db.mrs.length} MRs across 5 HQs · live from the CBO app`} right={<DateRangeControl />} />
      <KpiGrid min={190}>
        <Kpi label="MRs active" value={`${activeIds.size} / ${db.mrs.length}`} note={notStarted ? `${notStarted} not started today` : 'all MRs in the field'} tone={notStarted ? 'amber' : 'green'} onClick={() => nav('/field/performance')} />
        <Kpi label="Doctor visits" value={num(vis.length)} note={planned ? `of ${num(Math.max(planned, vis.length))} planned` : delta(vis.length, prevVis.length).text} tone="green" onClick={() => nav('/field/dcr')} />
        <Kpi label="Sales logged" value={lakh(logged)} note={r.key === 'all' ? 'in CBO' : d.text} tone={d.up || r.key === 'all' ? 'green' : 'red'} onClick={() => nav('/sales/secondary')} />
        <Kpi label="New doctors added" value={String(D.pendingDoctors)} note="waiting for HQ approval" tone="blue" onClick={() => nav('/field/approvals')} />
      </KpiGrid>
      <div className="flex flex-wrap gap-[18px]">
        <Section className="min-w-0 flex-[3_1_360px]" title="Live map" right={<span className="text-[13px] font-semibold text-green">● Updated 1 min ago</span>}>
          <svg viewBox="0 0 420 220" className="mt-3 h-auto w-full rounded-[14px] bg-[#F1F8F7]" role="img" aria-label={`Map: ${(Object.keys(PINS) as HQ[]).map((h) => `${h} ${todayHQ.get(h) ?? 'idle'}`).join(', ')}`}>
            <path d="M40 60 C 90 20, 170 30, 230 40 S 380 30, 400 80 S 390 190, 330 200 S 160 210, 100 190 S 20 120, 40 60 Z" fill="#E3F1EE" stroke="#CFE5E1" />
            <path d="M60 150 C 130 130, 200 140, 260 160 S 360 175, 400 160" fill="none" stroke="#BFDDF0" strokeWidth="3" />
            <g fontFamily="Inter, sans-serif" fontSize="11" fill="#334452">
              {(Object.keys(PINS) as HQ[]).map((h) => {
                const p = PINS[h]; const n = todayHQ.get(h) ?? 0;
                const c = n === 0 ? '#B91C1C' : h === 'Prayagraj' ? '#0369A1' : '#0F766E';
                return (
                  <g key={h} className="cursor-pointer" onClick={() => nav('/field/dcr')}>
                    {n > 0 && <circle cx={p.x} cy={p.y} r="14" fill={c} opacity=".18"><animate attributeName="r" values="8;16;8" dur="2.4s" repeatCount="indefinite" /></circle>}
                    <circle cx={p.x} cy={p.y} r="6" fill={c} />
                    <text x={p.lx} y={p.ly}>{h} · {n || 'idle'}</text>
                  </g>
                );
              })}
            </g>
          </svg>
        </Section>
        <Section className="flex min-w-0 flex-[2_1_240px] flex-col" title="Visit outcomes">
          <div className="mt-3.5 flex flex-col gap-3.5">
            {([['Sale', outc.sale, '#0F766E'], ['Visit only', outc.visit, '#0369A1'], ['Gift given', outc.gift, '#B45309'], ['No sale', outc.nosale, '#94A3B8']] as const).map(([l, n, c]) => (
              <div key={l} className="text-sm"><div className="flex justify-between"><span>{l}</span><b>{num(n)}</b></div><div className="mt-1.5"><Progress value={(n / total) * 100} color={c} h={8} /></div></div>
            ))}
            <button type="button" onClick={() => nav('/mr-app')} className="mt-2 flex items-center gap-2.5 rounded-[14px] bg-teal-deep px-3.5 py-3 text-left text-sm font-semibold text-white hover:bg-teal-rail"><Smartphone size={18} /><span className="flex-1">See what MRs see in CBO</span>→</button>
          </div>
        </Section>
      </div>
      <DataTable title="MRs today" right={<span className="text-[13px] text-ink-muted">Sales include orders and stockist sales logged today</span>} rows={rows} cols={cols} rowKey={(x) => x.m.id} onRowClick={(x) => nav(`/field/performance?open=${x.m.id}`)} exportName="MRs today" exportArea="Field" />
    </>
  );
}

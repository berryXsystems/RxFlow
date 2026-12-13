import { useNavigate } from 'react-router-dom';
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useDB, useD } from '@/store';
import { useRange } from '@/lib/range';
import { periodMetrics } from '@/lib/metrics';
import { delta, lakh } from '@/lib/format';
import { DateRangeControl } from '@/components/DateRange';
import { PageHeader, Kpi, KpiGrid, Section, BarRow } from '@/components/ui';
import { ChartTip } from '../home/Overview';

export default function AccountsOverview() {
  const db = useDB();
  const D = useD();
  const r = useRange();
  const nav = useNavigate();
  const cur = periodMetrics(db, r.from, r.to);
  const prev = periodMetrics(db, r.prevFrom, r.prevTo);
  const total = [...D.outstanding.values()].reduce((a, b) => a + Math.max(0, b), 0);
  const buckets = [0, 0, 0, 0];
  D.ageing.forEach((a) => a.forEach((v, i) => (buckets[i] += v)));
  const parties90 = [...D.ageing.values()].filter((a) => a[3] > 0.5).length;
  const sales30 = periodMetrics(db, '2026-11-14', '2026-12-13').sales;
  const dso = Math.round(total / (sales30 / 30));
  const cd = delta(cur.collections, prev.collections);
  const chart = ['0–30 days', '31–60 days', '61–90 days', '90+ days'].map((label, i) => ({ label, value: buckets[i]! }));
  const top = [...D.outstanding.entries()].filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 5);
  return (
    <>
      <PageHeader crumb="Accounts / Overview" title="Who owes us, and for how long?" sub="All bills are on credit · payments by Cheque, NEFT or UPI" right={<DateRangeControl />} />
      <KpiGrid>
        <Kpi label="Total outstanding" value={lakh(total)} note={`${[...D.outstanding.values()].filter((v) => v > 0.5).length} parties`} tone="plain" onClick={() => nav('/accounts/outstanding')} />
        <Kpi label="Collected" value={lakh(cur.collections)} note={r.key === 'all' ? `${Math.round((cur.collections / Math.max(1, cur.sales)) * 100)}% of sales` : cd.text} tone={r.key === 'all' || cd.up ? 'green' : 'red'} onClick={() => nav('/accounts/receipts')} />
        <Kpi label="Overdue 90+ days" value={lakh(buckets[3]!)} note={`${parties90} parties`} tone={parties90 ? 'red' : 'green'} onClick={() => nav('/insights/collections')} />
        <Kpi label="Days to collect" value={`${dso} days`} note="avg, on 30-day terms" tone={dso > 30 ? 'amber' : 'green'} />
      </KpiGrid>
      <div className="flex flex-wrap gap-[18px]">
        <Section title="Outstanding by age" className="flex-[3_1_380px]">
          <div className="h-[230px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chart}>
                <XAxis dataKey="label" tickLine={false} axisLine={{ stroke: '#E3EBF0' }} tick={{ fontSize: 12, fill: '#5B6B7A' }} />
                <YAxis hide />
                <Tooltip cursor={{ fill: '#F4F8F8' }} content={<ChartTip />} />
                <Bar dataKey="value" radius={[10, 10, 4, 4]} maxBarSize={80}>{chart.map((_, i) => <Cell key={i} fill={['#A7E3DA', '#5EEAD4', '#F5B35A', '#E25C5C'][i]} />)}</Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Section>
        <Section title="Biggest balances" className="flex flex-[2_1_280px] flex-col gap-3.5">
          <div className="flex flex-col gap-3.5">
            {top.map(([id, v]) => <BarRow key={id} label={D.partyName(id)} value={lakh(v)} pct={(v / top[0]![1]) * 100} color={(D.ageing.get(id)?.[3] ?? 0) > 0.5 ? '#B91C1C' : '#0F766E'} />)}
            <button type="button" onClick={() => nav('/accounts/outstanding')} className="self-start text-sm font-semibold text-blue hover:text-teal">See ageing by party →</button>
          </div>
        </Section>
      </div>
    </>
  );
}

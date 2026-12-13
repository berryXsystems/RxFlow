import { useNavigate } from 'react-router-dom';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useDB, useD } from '@/store';
import { useRange, inRange } from '@/lib/range';
import { lakh, num, rupee } from '@/lib/format';
import { DateRangeControl } from '@/components/DateRange';
import { DataTable, type Col } from '@/components/DataTable';
import { PageHeader, Kpi, KpiGrid, Section, Progress } from '@/components/ui';
import { ChartTip } from '../home/Overview';

export function useStockistPerf(from: string, to: string) {
  const db = useDB();
  const D = useD();
  return db.stockists.map((s) => {
    const inv = db.invoices.filter((i) => i.partyId === s.id && i.status === 'open' && inRange(i.date, from, to));
    const sec = db.secondary.filter((x) => x.stockistId === s.id && inRange(x.date, from, to));
    const recvUnits = inv.reduce((a, i) => a + i.items.reduce((b, x) => b + x.qty, 0), 0);
    const soldUnits = sec.reduce((a, x) => a + x.units, 0);
    return { s, primary: inv.reduce((a, i) => a + i.total, 0), bills: inv.length, secondary: sec.reduce((a, x) => a + x.value, 0), recvUnits, soldUnits, sell: recvUnits ? Math.min(100, (soldUnits / recvUnits) * 100) : 0, outstanding: D.outstanding.get(s.id) ?? 0, stock: D.stockistUnits.get(s.id) ?? 0 };
  });
}

export default function StockistsOverview() {
  const db = useDB();
  const r = useRange();
  const nav = useNavigate();
  const perf = useStockistPerf(r.from, r.to).sort((a, b) => b.primary - a.primary);
  const active = perf.filter((p) => p.bills > 0).length;
  const chart = perf.map((p) => ({ label: p.s.name.split(' ').slice(0, 2).join(' '), Primary: p.primary, Secondary: p.secondary }));
  const cols: Col<(typeof perf)[number]>[] = [
    { key: 'rank', header: '#', value: (p) => perf.indexOf(p) + 1, muted: true },
    { key: 'name', header: 'Stockist', th: true, value: (p) => p.s.name, render: (p) => <div><div>{p.s.name}</div><div className="text-xs font-normal text-ink-muted">{p.s.city}</div></div> },
    { key: 'p', header: 'Purchases', align: 'right', value: (p) => p.primary, render: (p) => <b>{lakh(p.primary)}</b> },
    { key: 's', header: 'Secondary', align: 'right', value: (p) => p.secondary, render: (p) => lakh(p.secondary) },
    { key: 'st', header: 'Sell-through', value: (p) => Math.round(p.sell), render: (p) => <div className="flex min-w-[120px] items-center gap-2"><Progress value={p.sell} /><span className="text-[13px] font-semibold">{Math.round(p.sell)}%</span></div> },
    { key: 'o', header: 'Outstanding', align: 'right', value: (p) => p.outstanding, render: (p) => rupee(p.outstanding) },
  ];
  return (
    <>
      <PageHeader crumb="Stockists / Overview" title="Which stockists are performing?" sub="Purchases from HQ, what they sold on to doctors, and what they owe" right={<DateRangeControl />} />
      <KpiGrid>
        <Kpi label="Active stockists" value={`${active} / ${db.stockists.length}`} note="billed in this period" tone="plain" onClick={() => nav('/stockists/list')} />
        <Kpi label="Purchases (primary)" value={lakh(perf.reduce((a, p) => a + p.primary, 0))} note={`${num(perf.reduce((a, p) => a + p.recvUnits, 0))} units`} tone="plain" />
        <Kpi label="Sold to doctors" value={lakh(perf.reduce((a, p) => a + p.secondary, 0))} note={`${num(perf.reduce((a, p) => a + p.soldUnits, 0))} units`} tone="plain" onClick={() => nav('/sales/secondary')} />
        <Kpi label="Outstanding" value={lakh(perf.reduce((a, p) => a + p.outstanding, 0))} note="all stockists" tone="plain" onClick={() => nav('/accounts/outstanding')} />
      </KpiGrid>
      <Section title="Purchases vs sold on" right={<span className="text-[13px] text-ink-muted"><span className="text-teal">■</span> Purchases <span className="ml-2 text-blue-sky">■</span> Sold to doctors</span>}>
        <div className="h-[260px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chart} barGap={3}>
              <XAxis dataKey="label" tickLine={false} axisLine={{ stroke: '#E3EBF0' }} tick={{ fontSize: 11, fill: '#5B6B7A' }} interval={0} angle={-20} textAnchor="end" height={50} />
              <YAxis hide />
              <Tooltip cursor={{ fill: '#F4F8F8' }} content={<ChartTip />} />
              <Bar dataKey="Primary" name="Purchases" fill="#0F766E" radius={[6, 6, 2, 2]} maxBarSize={26} />
              <Bar dataKey="Secondary" name="Sold to doctors" fill="#7DD3FC" radius={[6, 6, 2, 2]} maxBarSize={26} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Section>
      <DataTable title="Leaderboard" rows={perf} cols={cols} rowKey={(p) => p.s.id} onRowClick={(p) => nav(`/stockists/list?open=${p.s.id}`)} exportName="Stockist leaderboard" exportArea="Stockists" />
    </>
  );
}

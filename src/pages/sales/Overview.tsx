import { useNavigate } from 'react-router-dom';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useDB, useD } from '@/store';
import { useRange, inRange } from '@/lib/range';
import { bucketSeries, periodMetrics } from '@/lib/metrics';
import { lakh, num } from '@/lib/format';
import { productSales } from '@/lib/biz';
import { DateRangeControl } from '@/components/DateRange';
import { PageHeader, BarRow } from '@/components/ui';
import { ChartTip } from '../home/Overview';

function Step({ n, label, value, sub, tone, onClick }: { n: number; label: string; value: string; sub: string; tone?: 'amber' | 'dark'; onClick?: () => void }) {
  const bg = tone === 'amber' ? 'bg-amber-soft' : tone === 'dark' ? 'bg-teal text-white' : 'bg-page';
  return (
    <button type="button" onClick={onClick} className={`cd flex-[1_1_140px] rounded-2xl p-4 text-left ${bg}`}>
      <div className={`text-xs font-semibold ${tone === 'amber' ? 'text-amber' : tone === 'dark' ? 'text-mint' : 'text-ink-muted'}`}>{n} · {label}</div>
      <div className="font-display mt-2 text-[26px] font-bold">{value}</div>
      <div className={`text-[13px] ${tone === 'dark' ? 'text-mint-text' : 'text-ink-muted'}`}>{sub}</div>
    </button>
  );
}
const Arrow = () => <div className="hidden self-center text-xl text-teal sm:block" aria-hidden>›</div>;

export default function SalesOverview() {
  const db = useDB();
  const D = useD();
  const r = useRange();
  const nav = useNavigate();
  const m = periodMetrics(db, r.from, r.to);
  const orders = db.orders.filter((o) => inRange(o.date, r.from, r.to));
  const pending = db.orders.filter((o) => o.status === 'pending');
  const stockistInv = m.inv.filter((i) => i.partyType === 'stockist');
  const stockUnits = stockistInv.reduce((a, i) => a + i.items.reduce((s, x) => s + x.qty, 0), 0);
  const nStockists = new Set(stockistInv.map((i) => i.partyId)).size;
  const nMrs = new Set(m.inv.map((i) => i.mrId)).size;
  const sec = db.secondary.filter((s) => inRange(s.date, r.from, r.to));
  const secUnits = sec.reduce((a, s) => a + s.units, 0);
  const secValue = sec.reduce((a, s) => a + s.value, 0);
  const nov = db.statements.filter((s) => s.month === '2026-11');
  const prim = bucketSeries(m.inv, (i) => i.date, (i) => i.total, r.buckets);
  const secS = bucketSeries(sec, (s) => s.date, (s) => s.value, r.buckets);
  const chart = prim.map((p, i) => ({ label: p.label, Primary: p.value, Secondary: secS[i]!.value }));
  const top = [...productSales(db, D, r.from, r.to).entries()].sort((a, b) => b[1].value - a[1].value).slice(0, 4);
  const max = top[0]?.[1].value ?? 1;

  return (
    <>
      <PageHeader crumb="Sales & Billing / Overview" title={r.key === 'm1' ? 'How sales flowed this month' : 'How sales flowed'} sub="From the MR's order to the invoice, the stock and the MR's credit, in one chain" right={<DateRangeControl />} />
      <section className="rounded-[22px] bg-white p-6 shadow-card" data-tour="pipeline">
        <div className="text-[13px] font-bold uppercase tracking-[1px] text-teal">Primary sales: HQ → stockists</div>
        <div className="mt-4 flex flex-wrap items-stretch gap-2.5">
          <Step n={1} label="MR orders" value={num(orders.length)} sub="logged in CBO app" onClick={() => nav('/sales/orders')} />
          <Arrow />
          <Step n={2} label="Orders to bill" value={num(pending.length)} sub="waiting for office" tone="amber" onClick={() => nav('/sales/orders')} />
          <Arrow />
          <Step n={3} label="Invoices" value={num(m.bills)} sub={`${lakh(m.sales)} incl. GST`} onClick={() => nav('/sales/invoices')} />
          <Arrow />
          <Step n={4} label="Stock moved" value={num(stockUnits)} sub={`units, HQ → ${nStockists} stockists`} onClick={() => nav('/inventory/ledger')} />
          <Arrow />
          <Step n={5} label="Credited to MRs" value={lakh(m.sales)} sub={`across ${nMrs} MRs`} tone="dark" onClick={() => nav('/field/performance')} />
        </div>
        <div className="my-[22px] h-px bg-line" />
        <div className="text-[13px] font-bold uppercase tracking-[1px] text-blue">Secondary sales: stockists → doctors</div>
        <div className="mt-3.5 flex flex-wrap items-center gap-2.5 text-sm">
          <button type="button" onClick={() => nav('/sales/secondary')} className="rounded-[10px] bg-blue-soft px-3.5 py-2.5"><b>{num(sec.length)}</b> sales logged by MRs via stockist</button><span className="text-blue">›</span>
          <span className="rounded-[10px] bg-blue-soft px-3.5 py-2.5">Stockist stock <b>−{num(secUnits)}</b> units</span><span className="text-blue">›</span>
          <span className="rounded-[10px] bg-blue-soft px-3.5 py-2.5">Secondary sales <b>{lakh(secValue)}</b></span><span className="text-blue">›</span>
          <button type="button" onClick={() => nav('/stockists/statements')} className="rounded-[10px] bg-blue-soft px-3.5 py-2.5"><b>{nov.filter((s) => s.status === 'settled').length} of {nov.length}</b> month-end statements settled</button>
        </div>
      </section>
      <div className="flex flex-wrap gap-[18px]">
        <section className="min-w-0 flex-[3_1_380px] rounded-[22px] bg-white p-6 shadow-card">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display m-0 text-lg font-bold">Primary vs secondary</h2>
            <span className="text-[13px] text-ink-muted"><span className="text-teal">■</span> Primary <span className="ml-2 text-blue-sky">■</span> Secondary</span>
          </div>
          <div className="mt-5 h-[210px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chart} barGap={5} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
                <XAxis dataKey="label" tickLine={false} axisLine={{ stroke: '#E3EBF0' }} tick={{ fontSize: 12, fill: '#5B6B7A' }} />
                <YAxis hide />
                <Tooltip cursor={{ fill: '#F4F8F8' }} content={<ChartTip />} />
                <Bar dataKey="Primary" fill="#0F766E" radius={[8, 8, 3, 3]} maxBarSize={40} />
                <Bar dataKey="Secondary" fill="#7DD3FC" radius={[8, 8, 3, 3]} maxBarSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
        <section className="flex min-w-0 flex-[2_1_280px] flex-col gap-3.5 rounded-[22px] bg-white p-6 shadow-card">
          <h2 className="font-display m-0 text-lg font-bold">Top products</h2>
          {top.map(([pid, x]) => <BarRow key={pid} label={D.product.get(pid)?.name} value={lakh(x.value)} pct={(x.value / max) * 100} />)}
          <button type="button" onClick={() => nav('/reports/sales')} className="mt-1 self-start text-sm font-semibold text-blue hover:text-teal">See full product report →</button>
        </section>
      </div>
    </>
  );
}

import { useNavigate } from 'react-router-dom';
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Clock, CreditCard, Receipt } from 'lucide-react';
import { useDB, useD } from '@/store';
import { useUI } from '@/store/ui';
import { useRange, inRange } from '@/lib/range';
import { periodMetrics, bucketSeries } from '@/lib/metrics';
import { delta, lakh, num, rupee } from '@/lib/format';
import { DateRangeControl } from '@/components/DateRange';
import { Kpi, KpiGrid, LinkCard } from '@/components/ui';
import { daysToExpiry } from '@/store/derive';

export function ChartTip({ active, payload, label, money = true }: { active?: boolean; payload?: { value: number; name?: string; color?: string }[]; label?: string; money?: boolean }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-line bg-white px-3 py-2 text-[13px] shadow-lift">
      <div className="font-semibold">{label}</div>
      {payload.map((p, i) => (
        <div key={i} className="text-ink-muted">{payload.length > 1 && <span style={{ color: p.color }}>■ </span>}{p.name && payload.length > 1 ? `${p.name}: ` : ''}<b className="text-ink">{money ? lakh(p.value) : num(p.value)}</b></div>
      ))}
    </div>
  );
}

export function useAttention() {
  const db = useDB();
  const D = useD();
  const expiring = db.batches.filter((b) => b.hqQty > 0 && daysToExpiry(b.expiry) <= 60);
  const expValue = expiring.reduce((a, b) => a + b.hqQty * (D.product.get(b.productId)?.pts ?? 0), 0);
  const overdue = [...D.ageing.entries()].filter(([, a]) => a[3] > 0.5);
  const overdueValue = overdue.reduce((a, [, x]) => a + x[3], 0);
  const pending = db.orders.filter((o) => o.status === 'pending');
  const todayPending = pending.filter((o) => o.date.startsWith('2026-12-13')).length;
  return { expiring, expValue, overdue, overdueValue, pending, todayPending };
}

export default function HomeOverview() {
  const db = useDB();
  const r = useRange();
  const role = useUI((s) => s.role);
  const nav = useNavigate();
  const cur = periodMetrics(db, r.from, r.to);
  const prev = periodMetrics(db, r.prevFrom, r.prevTo);
  const att = useAttention();
  const all = r.key === 'all';
  const totalSales = cur.sales;
  const sd = delta(cur.sales, prev.sales);
  const cd = delta(cur.collections, prev.collections);
  const vd = delta(cur.visits, prev.visits);
  const bd = cur.bills - prev.bills;
  const series = bucketSeries(cur.inv, (i) => i.date, (i) => i.total, r.buckets);
  const approvedDocs = db.doctors.filter((d) => d.status === 'approved');
  const events = all
    ? [
        { n: num(cur.bills), t: 'bills raised since launch' },
        { n: String(db.stockists.length), t: 'stockists on RxFlow' },
        { n: String(approvedDocs.length), t: 'doctors approved' },
        { n: String(db.mrs.length), t: 'MRs using the CBO app' },
      ]
    : (() => {
        const onboarded = db.stockists.filter((s) => inRange(s.onboarded, r.from, r.to)).length;
        const settled = db.statements.filter((s) => s.settledOn && inRange(s.settledOn, r.from, r.to)).length;
        const docs = approvedDocs.filter((d) => d.decidedOn && inRange(d.decidedOn, r.from, r.to)).length;
        const grns = db.grns.filter((g) => inRange(g.date, r.from, r.to)).length;
        return [
          (() => {
            const st = new Set(cur.inv.filter((i) => i.partyType === 'stockist').map((i) => i.partyId)).size;
            const dr = new Set(cur.inv.filter((i) => i.partyType === 'doctor').map((i) => i.partyId)).size;
            return { n: num(cur.bills), t: `bills raised to ${st} stockist${st === 1 ? '' : 's'}${dr ? ` and ${dr} doctor${dr === 1 ? '' : 's'}` : ''}` };
          })(),
          onboarded > 0 ? { n: String(onboarded), t: `new stockist${onboarded > 1 ? 's' : ''} onboarded` } : { n: String(settled), t: 'month-end statements settled' },
          { n: String(docs), t: 'new doctors approved' },
          { n: String(grns), t: grns === 1 ? 'stock delivery received (GRN)' : 'stock deliveries received' },
        ];
      })();
  const collectedPct = Math.round((db.receipts.reduce((a, x) => a + x.amount, 0) / Math.max(1, db.invoices.reduce((a, x) => a + x.total, 0))) * 100);
  const tone = (up: boolean) => (up ? 'green' : 'red') as 'green' | 'red';

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-5" data-tour="cc">
        <div>
          <div className="text-sm font-medium text-ink-muted">Sunday, 13 December 2026</div>
          <h1 className="font-display mt-1.5 text-[30px] font-bold tracking-[-1.2px] sm:text-[38px]">Good evening, {role === 'manager' ? 'Vikas' : 'Admin'}</h1>
          <div className="mt-2 text-[15px] text-ink-muted">Showing <b className="text-ink">{r.label}</b>{r.hasPrev && ' · compared with the period before'}</div>
        </div>
        <DateRangeControl />
      </div>

      <KpiGrid>
        <Kpi label="Sales" value={lakh(totalSales)} note={all ? '6 months live' : sd.text} tone={all ? 'green' : tone(sd.up)} onClick={() => nav('/sales/invoices')} />
        <Kpi label="Collections" value={lakh(cur.collections)} note={all ? `${collectedPct}% collected` : cd.text} tone={all ? 'green' : tone(cd.up)} onClick={() => nav('/accounts/receipts')} />
        <Kpi label="Bills raised" value={num(cur.bills)} note={all ? `${db.stockists.length} parties` : `${bd >= 0 ? '▲' : '▼'} ${Math.abs(bd)} bills`} tone={all ? 'green' : tone(bd >= 0)} onClick={() => nav('/sales/invoices')} />
        <Kpi label="Doctor visits" value={num(cur.visits)} note={all ? `${approvedDocs.length} doctors` : vd.text} tone={all ? 'green' : tone(vd.up)} onClick={() => nav('/field/dcr')} />
      </KpiGrid>

      <div className="flex flex-wrap gap-[18px]">
        <section className="min-w-0 flex-[2_1_480px] rounded-[20px] bg-white px-[26px] py-6 shadow-card">
          <div className="flex items-baseline justify-between"><h2 className="font-display m-0 text-lg font-bold">Sales over time</h2><span className="text-[13px] text-ink-muted">incl. GST</span></div>
          <div className="mt-5 h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={series} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
                <XAxis dataKey="label" tickLine={false} axisLine={{ stroke: '#E3EBF0' }} tick={{ fontSize: 12, fill: '#5B6B7A' }} />
                <YAxis hide />
                <Tooltip cursor={{ fill: '#F4F8F8' }} content={<ChartTip />} />
                <Bar dataKey="value" radius={[10, 10, 4, 4]} maxBarSize={72} animationDuration={500}>
                  {series.map((_, i) => <Cell key={i} fill={i === series.length - 1 ? '#0F766E' : '#A7E3DA'} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
        <section className="flex min-w-0 flex-[1_1_300px] flex-col gap-[18px] rounded-[20px] bg-teal-deep px-[26px] py-6 text-white">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="font-display m-0 text-lg font-bold">What happened in this period</h2>
            <button type="button" onClick={() => nav('/home/activity')} className="whitespace-nowrap text-[13px] font-semibold text-accent hover:text-white">See all →</button>
          </div>
          {events.map((e) => (
            <div key={e.t} className="flex items-baseline gap-3.5 border-b border-white/10 pb-3.5 last:border-0">
              <span className="font-display min-w-[64px] text-[28px] font-bold text-accent">{e.n}</span>
              <span className="text-[15px] text-mint-text">{e.t}</span>
            </div>
          ))}
        </section>
      </div>

      <div>
        <div className="mb-3.5 flex items-baseline justify-between">
          <h2 className="font-display m-0 text-lg font-bold">Needs your attention</h2>
          <button type="button" onClick={() => nav('/home/attention')} className="text-[13px] font-semibold text-teal">See everything →</button>
        </div>
        <div className="grid gap-[18px]" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(260px, 100%), 1fr))' }}>
          <LinkCard icon={<Clock size={22} />} iconBg="#FDF6EC" iconFg="#B45309" title={`${att.expiring.length} batches expiring`} sub={`${lakh(att.expValue)} stock within 60 days`} onClick={() => nav('/inventory/batches?filter=60')} />
          <LinkCard icon={<CreditCard size={22} />} iconBg="#FDECEC" iconFg="#B91C1C" title={`${att.overdue.length} parties overdue`} sub={`${lakh(att.overdueValue)} pending 90+ days`} onClick={() => nav('/accounts/outstanding')} />
          <LinkCard icon={<Receipt size={22} />} iconBg="#EAF4FB" iconFg="#0369A1" title={`${att.pending.length} MR orders to bill`} sub={att.pending.length === 0 ? 'All caught up' : att.todayPending === att.pending.length ? 'Logged today in the CBO app' : `${rupee(att.pending.reduce((a, o) => a + o.value, 0))} waiting`} onClick={() => nav('/sales/orders')} />
        </div>
      </div>
    </>
  );
}

import { useNavigate } from 'react-router-dom';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useDB, useD } from '@/store';
import { useRange, inRange } from '@/lib/range';
import { bucketSeries } from '@/lib/metrics';
import { lakh, num, fexp } from '@/lib/format';
import { daysToExpiry } from '@/store/derive';
import { DateRangeControl } from '@/components/DateRange';
import { PageHeader, Kpi, KpiGrid, Section, Pill } from '@/components/ui';
import { ChartTip } from '../home/Overview';

export default function InventoryOverview() {
  const db = useDB();
  const D = useD();
  const r = useRange();
  const nav = useNavigate();
  const low = db.products.filter((p) => (D.hqStock.get(p.id) ?? 0) < p.reorderLevel);
  const exp = db.batches.filter((b) => b.hqQty > 0 && daysToExpiry(b.expiry) <= 90).sort((a, b) => a.expiry.localeCompare(b.expiry));
  const expVal = exp.reduce((a, b) => a + b.hqQty * (D.product.get(b.productId)?.pts ?? 0), 0);
  const grns = db.grns.filter((g) => inRange(g.date, r.from, r.to));
  const inv = db.invoices.filter((i) => inRange(i.date, r.from, r.to));
  const inS = bucketSeries(grns, (g) => g.date, (g) => g.items.reduce((a, x) => a + x.qty, 0), r.buckets);
  const outS = bucketSeries(inv, (i) => i.date, (i) => i.items.reduce((a, x) => a + x.qty, 0), r.buckets);
  const chart = inS.map((b, i) => ({ label: b.label, 'Received (GRN)': b.value, 'Billed out': outS[i]!.value }));
  return (
    <>
      <PageHeader crumb="Inventory / Overview" title="What's running out or expiring?" sub="Stock health at the Lucknow HQ warehouse · values at PTS" right={<DateRangeControl />} />
      <KpiGrid>
        <Kpi label="HQ stock value" value={lakh(D.hqValue)} note={`${num([...D.hqStock.values()].reduce((a, b) => a + b, 0))} units`} tone="plain" onClick={() => nav('/inventory/products')} />
        <Kpi label="Below reorder level" value={String(low.length)} note={low.length ? 'products to reorder' : 'all healthy'} tone={low.length ? 'red' : 'green'} onClick={() => nav('/insights/reorder')} />
        <Kpi label="Expiring in 90 days" value={String(exp.length)} note={`${lakh(expVal)} at risk`} tone="amber" onClick={() => nav('/inventory/batches?filter=90')} />
        <Kpi label="Stock received" value={lakh(grns.reduce((a, g) => a + g.value, 0))} note={`${grns.length} GRN${grns.length === 1 ? '' : 's'} in period`} tone="plain" onClick={() => nav('/inventory/grn')} />
      </KpiGrid>
      <Section title="Units in vs out" right={<span className="text-[13px] text-ink-muted"><span className="text-teal">■</span> Received <span className="ml-2 text-blue-sky">■</span> Billed out</span>}>
        <div className="h-[220px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chart} barGap={5}>
              <XAxis dataKey="label" tickLine={false} axisLine={{ stroke: '#E3EBF0' }} tick={{ fontSize: 12, fill: '#5B6B7A' }} />
              <YAxis hide />
              <Tooltip cursor={{ fill: '#F4F8F8' }} content={<ChartTip money={false} />} />
              <Bar dataKey="Received (GRN)" fill="#0F766E" radius={[8, 8, 3, 3]} maxBarSize={36} />
              <Bar dataKey="Billed out" fill="#7DD3FC" radius={[8, 8, 3, 3]} maxBarSize={36} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Section>
      <div className="grid gap-[18px] md:grid-cols-2">
        <Section title="Running low" right={<button type="button" onClick={() => nav('/insights/reorder')} className="text-[13px] font-semibold text-teal">Reorder planner →</button>}>
          <div className="flex flex-col divide-y divide-line-soft text-sm">
            {(low.length ? low : [...db.products].sort((a, b) => (D.hqStock.get(a.id) ?? 0) / a.reorderLevel - (D.hqStock.get(b.id) ?? 0) / b.reorderLevel)).slice(0, 5).map((p) => (
              <div key={p.id} className="flex justify-between py-2.5"><span>{p.name}</span><span><b>{num(D.hqStock.get(p.id) ?? 0)}</b> <span className="text-ink-muted">/ reorder at {p.reorderLevel}</span></span></div>
            ))}
          </div>
        </Section>
        <Section title="Expiring soonest" right={<button type="button" onClick={() => nav('/insights/expiry')} className="text-[13px] font-semibold text-teal">Expiry push plan →</button>}>
          <div className="flex flex-col divide-y divide-line-soft text-sm">
            {exp.slice(0, 5).map((b) => (
              <div key={b.id} className="flex items-center justify-between gap-2 py-2.5"><span>{D.product.get(b.productId)?.name}<span className="block text-xs text-ink-muted">{b.batchNo} · exp {fexp(b.expiry)} · {b.hqQty} units</span></span><Pill tone={daysToExpiry(b.expiry) <= 30 ? 'red' : 'amber'}>{daysToExpiry(b.expiry)} days</Pill></div>
            ))}
            {!exp.length && <div className="py-3 text-ink-muted">Nothing expires in the next 90 days.</div>}
          </div>
        </Section>
      </div>
    </>
  );
}

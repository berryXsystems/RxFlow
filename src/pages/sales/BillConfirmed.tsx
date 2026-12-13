import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { useD, useStore } from '@/store';
import { Button, Empty } from '@/components/ui';
import { CountUp } from '@/components/CountUp';
import { fdate, fexp, ftime, num, rupee, rupee2 } from '@/lib/format';
import { lineTaxable } from '@/lib/biz';
import { Steps } from './NewBill';

function Card({ n, bg, fg, title, children, link, to, i }: { n: number; bg: string; fg: string; title: string; children: React.ReactNode; link: string; to: string; i: number }) {
  const nav = useNavigate();
  return (
    <motion.div initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + i * 0.12 }} className="flex gap-3.5 rounded-2xl bg-white/[.06] p-4">
      <span className="flex h-[34px] w-[34px] flex-none items-center justify-center rounded-[10px] font-extrabold" style={{ background: bg, color: fg }}>{n}</span>
      <div className="min-w-0 flex-1"><div className="font-bold">{title}</div><div className="mt-1 text-sm leading-[1.7] text-mint-text">{children}</div></div>
      <button type="button" onClick={() => nav(to)} className="self-start whitespace-nowrap text-[13px] font-semibold text-accent hover:text-white">{link} →</button>
    </motion.div>
  );
}

export default function BillConfirmed() {
  const { id } = useParams();
  const D = useD();
  const nav = useNavigate();
  const impact = useStore((s) => (id ? s.impacts[id] : undefined));
  const iv = id ? D.invoice.get(id) : undefined;
  if (!iv || !impact) return <Empty title="Nothing to show" sub="This screen appears right after you confirm a new bill." action={<Button onClick={() => nav('/sales/new')}>Create a bill</Button>} />;
  const B = (n: number) => <b className="text-white">{num(n)}</b>;
  const mrPct = (n: number) => `${Math.round(n)}%`;
  return (
    <>
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-green-soft px-3 py-1.5 text-[13px] font-bold text-green">✓ Invoice {iv.no} created</span>
        <h1 className="font-display mt-3.5 text-[26px] font-bold tracking-[-1px] sm:text-[32px]">One bill. Everything else updated itself.</h1>
        <div className="mt-1.5 text-[15px] text-ink-muted">
          {impact.orderNos.length && impact.orderMeta
            ? <>Made from MR order <b className="text-ink">{impact.orderNos.join(', ')}</b>, which {impact.orderMeta.mrName} logged in the CBO app at {ftime(impact.orderMeta.time)}</>
            : <>Raised directly by {impact.by} for {D.partyName(iv.partyId)}</>}
        </div>
      </div>
      <Steps step={3} done />
      <div className="flex flex-wrap items-start gap-[18px]">
        <section className="flex min-w-0 flex-[2_1_340px] flex-col gap-4 rounded-[22px] bg-white p-6 shadow-card">
          <div className="flex justify-between gap-2.5">
            <div><div className="text-xs text-ink-muted">Billed to</div><div className="mt-0.5 text-base font-bold">{D.partyName(iv.partyId)}</div><div className="text-[13px] text-ink-muted">{D.partyCity(iv.partyId)}, UP · on credit</div></div>
            <div className="text-right"><div className="text-xs text-ink-muted">Date</div><div className="font-semibold">{fdate(iv.date)}</div></div>
          </div>
          <table className="t w-full text-sm">
            <thead><tr><th className="w-[56%] border-b border-line py-2 text-left text-xs font-semibold text-ink-muted">Item · batch</th><th className="w-[14%] border-b border-line py-2 text-right text-xs font-semibold text-ink-muted">Qty</th><th className="w-[30%] border-b border-line py-2 text-right text-xs font-semibold text-ink-muted">Amount</th></tr></thead>
            <tbody>
              {iv.items.map((it, i) => { const p = D.product.get(it.productId)!; const b = D.batch.get(it.batchId)!; return (
                <tr key={i}><td className="border-b border-line-soft py-2.5"><div className="font-semibold">{p.name}</div><div className="text-xs text-ink-muted">{b.batchNo} · exp {fexp(b.expiry)} · {iv.partyType === 'stockist' ? 'PTS' : 'PTR'} ₹{it.rate}</div></td><td className="border-b border-line-soft py-2.5 text-right">{it.qty}</td><td className="border-b border-line-soft py-2.5 text-right">{rupee(lineTaxable(it))}</td></tr>); })}
            </tbody>
          </table>
          <div className="flex flex-col gap-1.5 text-sm">
            <div className="flex justify-between"><span className="text-ink-muted">Taxable value</span><span>{rupee2(iv.taxable)}</span></div>
            <div className="flex justify-between"><span className="text-ink-muted">{iv.igst ? 'IGST' : 'CGST + SGST'}</span><span>{rupee2(iv.igst || iv.cgst + iv.sgst)}</span></div>
            <div className="font-display flex justify-between border-t border-line pt-2.5 text-xl font-bold"><span>Total</span><span>{rupee(iv.total)}</span></div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" className="flex-[1_1_100px]" onClick={() => nav(`/invoice/${iv.id}`)}>Print</Button>
            <Button variant="secondary" className="flex-[1_1_100px]" onClick={() => nav(`/sales/eway?new=${iv.id}`)}>E-way bill</Button>
            <Button className="flex-[1_1_100px]" onClick={() => toast('Shared on WhatsApp (demo)', { description: `${iv.no} sent to ${D.partyName(iv.partyId)}` })}>Share on WhatsApp</Button>
          </div>
        </section>
        <section className="flex min-w-0 flex-[3_1_420px] flex-col gap-3.5 rounded-[22px] bg-teal-deep p-[26px] text-white" data-tour="updated">
          <h2 className="font-display mb-1 text-[19px] font-bold">What RxFlow updated automatically</h2>
          <Card i={0} n={1} bg="#FCA5A5" fg="#7F1D1D" title="HQ inventory reduced" link="Inventory" to="/inventory/batches">
            {impact.batches.map((b) => <div key={b.batchNo}>{D.product.get(b.productId)?.name.replace(/ (Tab|Cap|Syrup.*)$/, '')} · {b.batchNo} &nbsp;{num(b.before)} → <b className="text-white"><CountUp from={b.before} to={b.after} format={num} /></b></div>)}
          </Card>
          {impact.stockist ? (
            <Card i={1} n={2} bg="#86EFAC" fg="#14532D" title="Stockist stock increased" link="Stockists" to="/stockists/stock">
              {impact.stockist.name}: <b className="text-white">+{impact.stockist.units} units</b> across {impact.stockist.products} product{impact.stockist.products > 1 ? 's' : ''} · {num(impact.stockist.before)} → {B(impact.stockist.after)} units on hand
            </Card>
          ) : (
            <Card i={1} n={2} bg="#86EFAC" fg="#14532D" title="Doctor sales increased" link="Doctors" to="/doctors/sales">{D.partyName(iv.partyId)}: <b className="text-white">+{rupee(iv.total)}</b> (HQ direct)</Card>
          )}
          <Card i={2} n={3} bg="#7DD3FC" fg="#0C4A6E" title="Party outstanding updated" link="Accounts" to={`/accounts/ledger?party=${iv.partyId}`}>
            {rupee(impact.outstanding.before)} → <b className="text-white"><CountUp from={impact.outstanding.before} to={impact.outstanding.after} format={rupee} /></b> · due in 30 days ({fdate(impact.outstanding.due)})
          </Card>
          <Card i={3} n={4} bg="#5EEAD4" fg="#134E4A" title="Credited to the MR's sales" link="Field Force" to="/field/performance">
            {impact.mr.name} ({impact.mr.hq} HQ) · Dec sales {rupee(impact.mr.before)} → <b className="text-white"><CountUp from={impact.mr.before} to={impact.mr.after} format={rupee} /></b> · target {mrPct(impact.mr.pctBefore)} → <b className="text-white"><CountUp from={impact.mr.pctBefore} to={impact.mr.pctAfter} format={mrPct} /></b>
          </Card>
          <Card i={4} n={5} bg="#CBD5E1" fg="#1E293B" title="Logged in the audit trail" link="Audit" to="/audit">
            Created by {impact.by} at {ftime(impact.ts)}{impact.orderNos.length ? ` · order ${impact.orderNos.join(', ')} marked billed` : ''}
          </Card>
        </section>
      </div>
    </>
  );
}

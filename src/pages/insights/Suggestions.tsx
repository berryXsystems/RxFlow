import * as React from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarPlus, PackagePlus, Hourglass, PhoneCall, TrendingUp, Stethoscope, FileCheck2, X } from 'lucide-react';
import { toast } from 'sonner';
import { useDB, useD, useDispatch } from '@/store';
import { PageHeader, Button, Pill } from '@/components/ui';
import { lakh, num, rupee } from '@/lib/format';
import { mrName } from '@/lib/biz';
import { reorderPlan, expiryPlan, collectionPlan, notVisited, growing } from './data';

interface Card { id: string; icon: React.ReactNode; tone: string; tag: string; title: string; why: string; action: string; run: () => void; secondary?: { label: string; to: string } }

export default function Suggestions() {
  const db = useDB();
  const D = useD();
  const nav = useNavigate();
  const dispatch = useDispatch();
  const [hidden, setHidden] = React.useState<string[]>([]);
  const cards: Card[] = [];

  const ro = reorderPlan(db, D).filter((x) => x.urgency !== 'Healthy' && x.suggest > 0);
  if (ro.length) cards.push({ id: 'reorder', icon: <PackagePlus size={20} />, tone: 'bg-red-soft text-red', tag: 'Stock', title: `Reorder ${ro.length} product${ro.length === 1 ? '' : 's'} before they run out`, why: `${ro.slice(0, 3).map((x) => `${x.p.name.split(' ').slice(0, 2).join(' ')} (${Math.round(x.cover)} days left)`).join(', ')}. Lead time from the manufacturer is ${db.manufacturer.leadDays} days.`, action: 'Prepare GRN', run: () => nav(`/inventory/grn?new=1&lines=${ro.slice(0, 6).map((x) => `${x.p.id}:${x.suggest}`).join(',')}`), secondary: { label: 'Reorder planner', to: '/insights/reorder' } });

  const ex = expiryPlan(db, D).filter((x) => x.days <= 90 && x.best);
  if (ex.length) { const e = ex[0]!; cards.push({ id: 'expiry', icon: <Hourglass size={20} />, tone: 'bg-amber-soft text-amber', tag: 'Expiry', title: `Push ${lakh(ex.reduce((a, x) => a + x.value, 0))} of stock expiring within 90 days`, why: `${e.p.name} batch ${e.b.batchNo} has ${num(e.b.hqQty)} units and ${e.days} days left. ${D.partyName(e.best!)} bought the most of it recently.`, action: `Bill to ${D.partyName(e.best!).split(' ').slice(0, 2).join(' ')} at ${e.disc}% off`, run: () => nav(`/sales/new?party=${e.best}&batch=${e.b.id}&qty=${Math.min(e.b.hqQty, Math.max(20, Math.round(e.bestQty / 2 / 10) * 10))}&disc=${e.disc}`), secondary: { label: 'Expiry push plan', to: '/insights/expiry' } }); }

  const co = collectionPlan(db, D).filter((x) => x.a[3] > 0.5);
  if (co.length) { const c = co[0]!; cards.push({ id: 'collect', icon: <PhoneCall size={20} />, tone: 'bg-violet-soft text-violet', tag: 'Collections', title: `${co.length} parties owe ${lakh(co.reduce((a, x) => a + x.a[3], 0))} for over 90 days`, why: `Start with ${D.partyName(c.id)}: ${rupee(c.a[3])} over 90 days, oldest bill ${c.oldestDays} days old.`, action: `Record receipt from ${D.partyName(c.id).split(' ').slice(0, 2).join(' ')}`, run: () => nav(`/accounts/receipts?new=1&party=${c.id}`), secondary: { label: 'Collection priorities', to: '/insights/collections' } }); }

  const nv = notVisited(db, D);
  if (nv.length) {
    const byMr = new Map<string, string[]>();
    nv.forEach((d) => byMr.set(d.mrId, [...(byMr.get(d.mrId) ?? []), d.id]));
    const top = [...byMr.entries()].sort((a, b) => b[1].length - a[1].length)[0]!;
    cards.push({ id: 'visits', icon: <Stethoscope size={20} />, tone: 'bg-blue-soft text-blue', tag: 'Field', title: `${nv.length} doctors not visited in 30+ days`, why: `${mrName(D, top[0])} has ${top[1].length} of them: ${top[1].slice(0, 3).map((id) => D.doctor.get(id)?.name).join(', ')}${top[1].length > 3 ? '…' : ''}.`, action: `Add to ${mrName(D, top[0]).split(' ')[0]}'s Monday tour`, run: () => {
      const ex2 = db.tours.find((t) => t.mrId === top[0] && t.date === '2026-12-14');
      dispatch('tourPlan', { mrId: top[0], date: '2026-12-14', doctorIds: [...new Set([...(ex2?.doctorIds ?? []), ...top[1]])] });
      toast.success('Added to tour plan', { description: `${top[1].length} doctors on Mon, 14 Dec for ${mrName(D, top[0])}` });
      setHidden((h) => [...h, 'visits']);
    }, secondary: { label: 'Coverage', to: '/doctors/coverage' } });
  }

  const gr = growing(db, D).filter((x) => x.g > 0.15);
  if (gr.length) { const g = gr[0]!; cards.push({ id: 'grow', icon: <TrendingUp size={20} />, tone: 'bg-green-soft text-green', tag: 'Growth', title: `${g.p.name} is up ${Math.round(g.g * 100)}% in the last 30 days`, why: `${num(g.cur)} units vs ${num(g.prev)} the month before. HQ has ${num(g.stock)} units — ${g.stock < g.cur ? 'less than a month of demand' : 'enough for now'}.${gr.length > 1 ? ` Also growing: ${gr.slice(1, 3).map((x) => x.p.name.split(' ').slice(0, 2).join(' ')).join(', ')}.` : ''}`, action: 'Prepare GRN', run: () => nav(`/inventory/grn?new=1&lines=${g.p.id}:${Math.ceil(g.cur / 50) * 50}`), secondary: { label: 'Product sales', to: '/reports?r=product-sales' } }); }

  const pend = db.statements.filter((s) => s.status === 'pending' && s.month === '2026-11');
  if (pend.length) cards.push({ id: 'stmts', icon: <FileCheck2 size={20} />, tone: 'bg-mint-soft text-teal', tag: 'Stockists', title: `${pend.length} November statements still open`, why: `${pend.map((s) => D.partyName(s.stockistId)).join(', ')}. Settling them locks the closing stock as December's opening.`, action: 'Settle all now', run: () => { pend.forEach((s) => dispatch('settleStatement', { stockistId: s.stockistId, month: s.month })); toast.success(`${pend.length} statements settled`); }, secondary: { label: 'Statements', to: '/stockists/statements?m=2026-11' } });

  if (D.pendingDoctors) cards.push({ id: 'docs', icon: <CalendarPlus size={20} />, tone: 'bg-blue-soft text-blue', tag: 'Doctors', title: `${D.pendingDoctors} new doctors waiting for approval`, why: 'MRs added them in the CBO app. Until approved, their visits and sales don’t count in coverage.', action: 'Review approvals', run: () => nav('/doctors/approvals') });

  const shown = cards.filter((c) => !hidden.includes(c.id));
  return (
    <>
      <PageHeader crumb="Insights / Smart suggestions" title="What should I do next?" sub="Rule-based suggestions from your own data — each one is a click away" />
      {!shown.length && <div className="cd p-10 text-center text-ink-muted">All caught up. New suggestions appear as your data changes.</div>}
      <div className="grid gap-4 md:grid-cols-2">
        {shown.map((c) => (
          <div key={c.id} className="cd relative flex flex-col gap-3 p-5">
            <button type="button" aria-label="Dismiss" onClick={() => setHidden([...hidden, c.id])} className="absolute right-3 top-3 rounded-lg p-1 text-ink-muted hover:bg-page"><X size={16} /></button>
            <div className="flex items-center gap-3"><span className={`grid h-10 w-10 place-items-center rounded-xl ${c.tone}`}>{c.icon}</span><Pill tone="slate">{c.tag}</Pill></div>
            <div className="font-display pr-6 text-[17px] font-semibold leading-snug">{c.title}</div>
            <div className="text-sm text-ink-muted">{c.why}</div>
            <div className="mt-auto flex flex-wrap items-center gap-3 pt-1">
              <Button onClick={c.run}>{c.action}</Button>
              {c.secondary && <button type="button" onClick={() => nav(c.secondary!.to)} className="text-sm font-semibold text-blue hover:text-teal">{c.secondary.label} →</button>}
            </div>
          </div>
        ))}
      </div>
      <div className="text-[13px] text-ink-muted">Suggestions use simple, transparent rules (stock cover, days to expiry, ageing, last visit, 30-day growth) — no black box.</div>
    </>
  );
}

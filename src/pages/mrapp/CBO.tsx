import * as React from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, Check, ChevronLeft, CloudOff, Wifi, Plus, X } from 'lucide-react';
import { useDB, useD, useDispatch } from '@/store';
import { TODAY_ISO } from '@/lib/clock';
import { rupee, num } from '@/lib/format';
import { cn } from '@/lib/utils';
import { GIFTS, SPECIALITIES, AREAS } from '@/data/catalog';
import type { Outcome } from '@/data/types';

type Screen =
  | { k: 'plan' }
  | { k: 'visit'; doctorId: string }
  | { k: 'sale'; doctorId: string; preset?: boolean }
  | { k: 'month' }
  | { k: 'add' }
  | { k: 'done'; title: string; lines: string[]; link?: { label: string; to: string } };

const OUT: Record<Outcome, { l: string; cls: string }> = {
  sale: { l: 'Sale', cls: 'bg-green-soft text-green' },
  visit: { l: 'Visited', cls: 'bg-blue-soft text-blue' },
  gift: { l: 'Gift', cls: 'bg-amber-soft text-amber' },
  nosale: { l: 'No sale', cls: 'bg-[#EEF2F5] text-ink-muted' },
};

export function CBO({ mrId, initial, offline, setOffline, onDone }: { mrId: string; initial: Screen; offline: boolean; setOffline: (v: boolean) => void; onDone?: () => void }) {
  const [stack, setStack] = React.useState<Screen[]>([initial]);
  const s = stack[stack.length - 1]!;
  const push = (x: Screen) => setStack([...stack, x]);
  const back = () => setStack(stack.length > 1 ? stack.slice(0, -1) : stack);
  const home = (k: 'plan' | 'month' = 'plan') => setStack([{ k }]);
  const props = { mrId, push, back, home, offline, setOffline, onDone };
  return (
    <div className="flex h-full flex-col bg-page text-ink">
      <div className="min-h-0 flex-1 overflow-y-auto">
        {s.k === 'plan' && <Plan {...props} />}
        {s.k === 'visit' && <LogVisit {...props} doctorId={s.doctorId} />}
        {s.k === 'sale' && <LogSale {...props} doctorId={s.doctorId} preset={s.preset} />}
        {s.k === 'month' && <Month {...props} />}
        {s.k === 'add' && <AddDoctor {...props} />}
        {s.k === 'done' && <Done {...props} s={s} />}
      </div>
      {(s.k === 'plan' || s.k === 'month') && (
        <div className="flex border-t border-line bg-white text-[11px] font-semibold">
          {(['plan', 'month'] as const).map((k) => (
            <button key={k} type="button" onClick={() => home(k)} className={cn('flex-1 py-2.5', s.k === k ? 'text-teal' : 'text-ink-muted')}>{k === 'plan' ? "Today's plan" : 'My month'}</button>
          ))}
        </div>
      )}
    </div>
  );
}

type P = { mrId: string; push: (s: Screen) => void; back: () => void; home: (k?: 'plan' | 'month') => void; offline: boolean; setOffline: (v: boolean) => void; onDone?: () => void };

function SyncChip({ offline, setOffline, mrId }: { offline: boolean; setOffline: (v: boolean) => void; mrId: string }) {
  const db = useDB();
  const dispatch = useDispatch();
  const pending = db.visits.filter((v) => v.mrId === mrId && !v.synced).length;
  return (
    <button type="button" title="Toggle offline mode" onClick={() => { if (offline && pending) dispatch('syncOffline', { mrId }); setOffline(!offline); }}
      className="flex items-center gap-1 rounded-full bg-white/15 px-2 py-[3px] text-[11px] hover:bg-white/25">
      {offline ? <><CloudOff size={11} /> Offline{pending ? ` · ${pending}` : ''}</> : pending ? <><Wifi size={11} /> {pending} to sync</> : <><Check size={11} /> Synced</>}
    </button>
  );
}

function Header({ title, back, sub }: { title: string; back?: () => void; sub?: string }) {
  return (
    <div className="border-b border-line bg-white px-[18px] pb-3 pt-5">
      {back && <button type="button" onClick={back} className="flex items-center gap-0.5 text-xs text-ink-muted hover:text-teal"><ChevronLeft size={14} />{sub ?? 'Back'}</button>}
      <div className="font-display mt-1.5 text-[19px] font-bold">{title}</div>
    </div>
  );
}

function usePlan(mrId: string) {
  const db = useDB();
  const D = useD();
  const tour = db.tours.find((t) => t.mrId === mrId && t.date === TODAY_ISO);
  const today = db.visits.filter((v) => v.mrId === mrId && v.date.startsWith(TODAY_ISO));
  const ids = [...(tour?.doctorIds ?? [])];
  today.forEach((v) => { if (!ids.includes(v.doctorId)) ids.push(v.doctorId); });
  return ids.map((id) => ({ d: D.doctor.get(id)!, v: today.filter((x) => x.doctorId === id).slice(-1)[0] })).filter((x) => x.d);
}

function Plan({ mrId, push, offline, setOffline }: P) {
  const D = useD();
  const mr = D.mr.get(mrId)!;
  const plan = usePlan(mrId);
  const done = plan.filter((x) => x.v).length;
  const next = plan.find((x) => !x.v);
  return (
    <>
      <div className="bg-teal px-[18px] pb-[18px] pt-[22px] text-white">
        <div className="flex items-center justify-between"><span className="text-xs font-bold text-mint">CBO</span><SyncChip offline={offline} setOffline={setOffline} mrId={mrId} /></div>
        <div className="font-display mt-2.5 text-xl font-bold">Good evening, {mr.name.split(' ')[0]}</div>
        <div className="mt-0.5 text-[13px] text-mint-text">Today's plan · {done} of {plan.length} doctors done</div>
        <div className="mt-2.5 h-1.5 rounded-md bg-white/20"><div className="h-1.5 rounded-md bg-mint transition-all" style={{ width: `${plan.length ? (done / plan.length) * 100 : 0}%` }} /></div>
      </div>
      <div className="flex flex-col gap-2 p-3">
        {plan.map(({ d, v }) => {
          const isNext = next?.d.id === d.id;
          if (isNext) return (
            <div key={d.id} className="rounded-[14px] border-2 border-teal bg-white p-3">
              <div className="text-sm font-semibold">{d.name}</div><div className="text-xs text-ink-muted">{d.speciality} · {d.area}</div>
              <div className="mt-2.5 flex gap-1.5">
                {(['sale', 'nosale', 'gift', 'visit'] as Outcome[]).map((o) => (
                  <button key={o} type="button" onClick={() => push(o === 'sale' ? { k: 'sale', doctorId: d.id } : { k: 'visit', doctorId: d.id })} className={cn('flex-1 rounded-lg py-2 text-xs', o === 'sale' ? 'bg-teal font-bold text-white hover:bg-teal-rail' : 'bg-field font-semibold hover:bg-mint-hover')}>{o === 'sale' ? 'Sale' : o === 'nosale' ? 'No sale' : o === 'gift' ? 'Gift' : 'Visit'}</button>
                ))}
              </div>
            </div>
          );
          return (
            <button type="button" key={d.id} onClick={() => push({ k: 'visit', doctorId: d.id })} className={cn('flex items-center justify-between rounded-[14px] bg-white p-3 text-left', !v && 'opacity-70')}>
              <div><div className="text-sm font-semibold">{d.name}</div><div className="text-xs text-ink-muted">{d.speciality} · {d.area}{!v ? ' · later' : ''}</div></div>
              {v && <span className={cn('rounded-full px-2 py-[3px] text-[11px] font-bold', OUT[v.outcome].cls)}>{OUT[v.outcome].l}{!v.synced ? ' ·  ⟳' : ''}</span>}
            </button>
          );
        })}
        <button type="button" onClick={() => push({ k: 'add' })} className="rounded-[14px] border-[1.5px] border-dashed border-[#A7CFC9] p-[11px] text-center text-[13px] font-semibold text-teal hover:bg-mint-soft">+ Add unplanned doctor</button>
      </div>
    </>
  );
}

function LogVisit({ mrId, doctorId, push, back, offline }: P & { doctorId: string }) {
  const D = useD();
  const dispatch = useDispatch();
  const d = D.doctor.get(doctorId)!;
  const [o, setO] = React.useState<Outcome>('visit');
  const [gift, setGift] = React.useState(GIFTS[0]!);
  const [photo, setPhoto] = React.useState(false);
  const [note, setNote] = React.useState('');
  const save = () => {
    if (o === 'sale') return push({ k: 'sale', doctorId });
    dispatch('visit', { mrId, doctorId, outcome: o, gift: o === 'gift' ? gift : undefined, photo: o === 'gift' ? photo : undefined, note: note || undefined, offline });
    push({ k: 'done', title: offline ? 'Saved offline' : 'Visit logged', lines: [`${d.name} · ${OUT[o].l}${o === 'gift' ? ` · ${gift}` : ''}`, offline ? 'Will sync to RxFlow when you are back online' : 'Now in RxFlow → Field Force → DCR & visits', o === 'gift' && photo ? 'Photo of the gift handover attached' : ''].filter(Boolean), link: { label: 'Open DCR in RxFlow', to: '/field/dcr' } });
  };
  return (
    <>
      <Header title="Log visit" back={back} sub={d.name} />
      <div className="flex flex-col gap-3 p-4">
        <div className="text-xs text-ink-muted">{d.speciality} · {d.area} · class {d.cls}</div>
        <div className="grid grid-cols-2 gap-2">
          {(['sale', 'nosale', 'gift', 'visit'] as Outcome[]).map((x) => (
            <button key={x} type="button" onClick={() => setO(x)} className={cn('rounded-xl border py-3 text-[13px] font-semibold', o === x ? 'border-teal bg-mint-soft text-teal' : 'border-line bg-white')}>{x === 'sale' ? 'Sale' : x === 'nosale' ? 'No sale' : x === 'gift' ? 'Gift' : 'Visit only'}</button>
          ))}
        </div>
        {o === 'gift' && (
          <>
            <label className="rounded-[10px] border border-line bg-white px-3 py-2 text-[13px]"><div className="text-[11px] text-ink-muted">Gift</div>
              <select aria-label="Gift" value={gift} onChange={(e) => setGift(e.target.value)} className="w-full bg-transparent outline-none">{GIFTS.map((g) => <option key={g}>{g}</option>)}</select></label>
            <button type="button" onClick={() => setPhoto(!photo)} className={cn('flex items-center gap-3 rounded-xl border p-3 text-left text-[13px]', photo ? 'border-teal bg-mint-soft' : 'border-dashed border-[#A7CFC9] bg-white')}>
              {photo ? <span className="grid h-12 w-12 place-items-center rounded-lg bg-gradient-to-br from-[#5EEAD4] to-teal text-white"><Check size={18} /></span> : <span className="grid h-12 w-12 place-items-center rounded-lg bg-field text-teal"><Camera size={18} /></span>}
              <span><b>{photo ? 'Photo attached' : 'Take photo'}</b><span className="block text-xs text-ink-muted">{photo ? 'gift_handover.jpg · 1.2 MB' : 'Proof of gift handover'}</span></span>
            </button>
          </>
        )}
        <label className="rounded-[10px] border border-line bg-white px-3 py-2 text-[13px]"><div className="text-[11px] text-ink-muted">Note (optional)</div>
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. asked for Cefora samples" className="w-full bg-transparent outline-none" /></label>
        <button type="button" onClick={save} className="mt-2 rounded-xl bg-teal py-3 text-sm font-bold text-white hover:bg-teal-rail">{o === 'sale' ? 'Next: add products' : offline ? 'Save offline' : 'Save visit'}</button>
      </div>
    </>
  );
}

type Line = { productId: string; qty: number; disc: number };

function LogSale({ mrId, doctorId, back, push, preset, offline }: P & { doctorId: string; preset?: boolean }) {
  const db = useDB();
  const D = useD();
  const dispatch = useDispatch();
  const d = D.doctor.get(doctorId)!;
  const mr = D.mr.get(mrId)!;
  const stockists = db.stockists.filter((s) => s.city === mr.hq);
  const [mode, setMode] = React.useState<'direct' | 'via'>('via');
  const [sid, setSid] = React.useState(stockists[0]?.id ?? db.stockists[0]!.id);
  const [lines, setLines] = React.useState<Line[]>(preset ? [{ productId: 'p1', qty: 20, disc: 2 }, { productId: db.products.find((p) => p.name.startsWith('Calvita'))?.id ?? 'p4', qty: 10, disc: 0 }] : [{ productId: 'p1', qty: 10, disc: 0 }]);
  const [adding, setAdding] = React.useState(false);
  const stock = db.stockistStock[sid] ?? {};
  const val = (l: Line) => l.qty * (D.product.get(l.productId)?.ptr ?? 0) * (1 - l.disc / 100);
  const total = lines.reduce((a, l) => a + val(l), 0);
  const gst = lines.reduce((a, l) => a + val(l) * ((D.product.get(l.productId)?.gst ?? 12) / 100), 0);
  const short = mode === 'via' ? lines.find((l) => l.qty > (stock[l.productId] ?? 0)) : undefined;
  const save = () => {
    const before = lines.map((l) => [l.productId, stock[l.productId] ?? 0] as const);
    const monthBefore = D.mrMonth.get(mrId)!;
    if (mode === 'via') {
      dispatch('secondarySale', { mrId, stockistId: sid, doctorId, items: lines.map((l) => ({ productId: l.productId, qty: l.qty, ptr: D.product.get(l.productId)!.ptr, disc: l.disc })), offline });
      push({ k: 'done', title: 'Sale saved', lines: [
        ...before.map(([pid, q]) => { const l = lines.find((x) => x.productId === pid)!; return `${D.partyName(sid).split(' ').slice(0, 2).join(' ')} · ${D.product.get(pid)?.name.split(' ').slice(0, 2).join(' ')}: ${q} → ${q - l.qty}`; }),
        `Your secondary this month: ${rupee(monthBefore.secondary)} → ${rupee(monthBefore.secondary + Math.round(total))}`,
        `${d.name}: +${rupee(total)} in doctor-wise sales`,
      ], link: { label: 'See it in Daily secondary', to: '/sales/secondary' } });
    } else {
      dispatch('mrOrder', { mrId, doctorId, items: lines.map((l) => ({ productId: l.productId, qty: l.qty, rate: D.product.get(l.productId)!.ptr, disc: l.disc })), offline });
      push({ k: 'done', title: 'Order sent to HQ', lines: [`${rupee(total + gst)} incl. GST for ${d.name}`, 'Waiting in RxFlow → Sales → Orders to bill', 'When the office bills it, it counts towards your target'], link: { label: 'Open Orders to bill', to: '/sales/orders' } });
    }
  };
  return (
    <>
      <Header title="Log a sale" back={back} sub={d.name} />
      <div className="flex flex-col gap-3 px-4 py-3.5">
        <div className="flex rounded-[10px] bg-field p-[3px] text-xs">
          {(['direct', 'via'] as const).map((m) => <button key={m} type="button" onClick={() => setMode(m)} className={cn('flex-1 rounded-lg p-2', mode === m ? 'bg-white font-bold text-teal shadow-sm' : 'text-ink-2')}>{m === 'direct' ? 'Direct from HQ' : 'Via stockist'}</button>)}
        </div>
        {mode === 'via' && (
          <label className="rounded-[10px] border border-line bg-white px-3 py-2 text-[13px]"><div className="text-[11px] text-ink-muted">Stockist</div>
            <select aria-label="Stockist" value={sid} onChange={(e) => setSid(e.target.value)} className="w-full bg-transparent outline-none">{(stockists.length ? stockists : db.stockists).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
        )}
        {lines.map((l, i) => {
          const p = D.product.get(l.productId)!;
          return (
            <div key={i} className="rounded-xl border border-line bg-white p-3 text-[13px]">
              <div className="flex items-center justify-between gap-2 font-semibold"><span className="truncate">{p.name}</span>
                <span className="flex items-center gap-1">
                  <button type="button" aria-label="Less" onClick={() => setLines(lines.map((x, j) => (j === i ? { ...x, qty: Math.max(1, x.qty - 5) } : x)))} className="h-6 w-6 rounded-md bg-field">−</button>
                  <span className="w-9 text-center">× {l.qty}</span>
                  <button type="button" aria-label="More" onClick={() => setLines(lines.map((x, j) => (j === i ? { ...x, qty: x.qty + 5 } : x)))} className="h-6 w-6 rounded-md bg-field">+</button>
                  <button type="button" aria-label="Remove" onClick={() => setLines(lines.filter((_, j) => j !== i))} className="ml-1 text-ink-muted hover:text-red"><X size={14} /></button>
                </span>
              </div>
              <div className="mt-1.5 flex items-center justify-between gap-1 whitespace-nowrap text-[12px] text-ink-muted">
                <span><span className="text-[11px]">PTS ₹{p.pts}</span> · PTR ₹{p.ptr} · disc <select aria-label="Discount" value={l.disc} onChange={(e) => setLines(lines.map((x, j) => (j === i ? { ...x, disc: Number(e.target.value) } : x)))} className="bg-transparent font-semibold text-ink">{[0, 2, 5, 8, 10].map((v) => <option key={v} value={v}>{v}%</option>)}</select></span>
                <span className="font-semibold text-ink">{rupee(val(l))}</span>
              </div>
              {mode === 'via' && <div className={cn('mt-1 text-[11px]', l.qty > (stock[l.productId] ?? 0) ? 'font-semibold text-red' : 'text-ink-muted')}>{num(stock[l.productId] ?? 0)} at this stockist</div>}
            </div>
          );
        })}
        {adding ? (
          <select aria-label="Add product" autoFocus defaultValue="" onChange={(e) => { if (e.target.value) setLines([...lines, { productId: e.target.value, qty: 10, disc: 0 }]); setAdding(false); }} className="rounded-[10px] border border-teal bg-white p-2 text-[13px]">
            <option value="" disabled>Choose a product…</option>
            {db.products.filter((p) => p.active && !lines.some((l) => l.productId === p.id)).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        ) : <button type="button" onClick={() => setAdding(true)} className="flex items-center gap-1 text-[13px] font-semibold text-teal"><Plus size={14} /> Add product</button>}
        <div className="rounded-xl bg-mint-soft p-3 text-xs leading-relaxed text-[#0B4F4A]">
          {mode === 'via' ? <>Saved as <b>daily secondary</b>: stockist stock goes down, and the sale counts for you and {d.name}.</> : <>Sent to HQ as an <b>order to bill</b>: the office raises the invoice and ships from HQ stock.</>}
        </div>
        {short && <div className="text-xs font-semibold text-red">Not enough {D.product.get(short.productId)?.name.split(' ')[0]} at this stockist.</div>}
        <div className="font-display flex justify-between text-lg font-bold"><span>Total</span><span>{rupee(mode === 'via' ? total : total + gst)}</span></div>
        {mode === 'direct' && <div className="-mt-2 text-right text-[11px] text-ink-muted">incl. GST {rupee(gst)}</div>}
        <button type="button" disabled={!lines.length || !!short} onClick={save} className="rounded-xl bg-teal p-[13px] text-sm font-bold text-white hover:bg-teal-rail disabled:opacity-40">{offline ? 'Save offline' : mode === 'via' ? 'Save sale' : 'Send order to HQ'}</button>
      </div>
    </>
  );
}

function Month({ mrId, push, offline, setOffline }: P) {
  const db = useDB();
  const D = useD();
  const dispatch = useDispatch();
  const mr = D.mr.get(mrId)!;
  const mm = D.mrMonth.get(mrId)!;
  const visits = db.visits.filter((v) => v.mrId === mrId && v.date >= '2026-12-01');
  const docs = db.doctors.filter((d) => d.mrId === mrId && d.status === 'approved');
  const covered = new Set(visits.map((v) => v.doctorId)).size;
  const added = db.doctors.filter((d) => d.mrId === mrId && d.addedBy === mr.name).sort((a, b) => b.addedOn.localeCompare(a.addedOn)).slice(0, 2);
  const unsynced = db.visits.filter((v) => v.mrId === mrId && !v.synced).length;
  return (
    <>
      <div className="bg-teal-deep px-[18px] pb-5 pt-[22px] text-white">
        <div className="flex items-center justify-between"><span className="text-xs font-bold text-mint">MY MONTH · DECEMBER</span><SyncChip offline={offline} setOffline={setOffline} mrId={mrId} /></div>
        <div className="font-display mt-2 text-[30px] font-bold">{rupee(mm.primary)}</div>
        <div className="text-[13px] text-mint-text">of {rupee(mr.target)} target</div>
        <div className="mt-3 h-2 rounded-lg bg-white/20"><div className="h-2 rounded-lg bg-accent transition-all" style={{ width: `${Math.min(100, mm.pct)}%` }} /></div>
        <div className="mt-1.5 text-xs font-bold text-accent">{Math.round(mm.pct)}% achieved · + {rupee(mm.secondary)} secondary</div>
      </div>
      <div className="flex flex-col gap-2.5 p-3.5">
        {added.map((d) => (
          <div key={d.id} className="rounded-[14px] bg-white p-3.5">
            <div className="text-xs text-ink-muted">New doctor added</div>
            <div className="mt-0.5 text-[15px] font-bold">{d.name}</div><div className="text-xs text-ink-muted">{d.speciality} · {d.area}</div>
            <div className={cn('mt-2.5 inline-block rounded-full px-2.5 py-1 text-xs font-bold', d.status === 'pending' ? 'bg-amber-soft text-amber' : d.status === 'approved' ? 'bg-green-soft text-green' : 'bg-red-soft text-red')}>{d.status === 'pending' ? 'Waiting for HQ approval' : d.status === 'approved' ? 'Approved by HQ' : 'Not approved'}</div>
          </div>
        ))}
        <div className="flex justify-between rounded-[14px] bg-white p-3.5 text-sm"><span>Visits this month</span><b>{visits.length}</b></div>
        <div className="flex justify-between rounded-[14px] bg-white p-3.5 text-sm"><span>Doctors covered</span><b>{covered} / {docs.length}</b></div>
        <div className="flex justify-between rounded-[14px] bg-white p-3.5 text-sm"><span>Gifts given</span><b>{visits.filter((v) => v.outcome === 'gift').length}</b></div>
        {unsynced > 0 ? (
          <div className="flex items-center justify-between gap-2 rounded-[14px] bg-amber-soft px-3.5 py-3 text-[13px] text-[#7C3A0A]">
            <span>{offline ? 'Offline' : 'Back online'}: {unsynced} visit{unsynced === 1 ? '' : 's'} will sync{offline ? " when you're back online" : ''}</span>
            {!offline && <button type="button" onClick={() => dispatch('syncOffline', { mrId })} className="rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-amber">Sync now</button>}
          </div>
        ) : <div className="rounded-[14px] bg-green-soft px-3.5 py-3 text-[13px] text-green">✓ Everything is synced with RxFlow</div>}
        <button type="button" onClick={() => push({ k: 'add' })} className="rounded-[14px] border-[1.5px] border-dashed border-[#A7CFC9] p-[11px] text-center text-[13px] font-semibold text-teal">+ Add a new doctor</button>
      </div>
    </>
  );
}

function AddDoctor({ mrId, back, push }: P) {
  const D = useD();
  const dispatch = useDispatch();
  const mr = D.mr.get(mrId)!;
  const [f, setF] = React.useState({ name: 'Dr. Ritu Agarwal', speciality: 'Dermatologist', area: AREAS[mr.hq][0]!, phone: '98390 41275' });
  const save = () => {
    dispatch('addDoctor', { mrId, ...f });
    push({ k: 'done', title: 'Sent for approval', lines: [`${f.name.startsWith('Dr.') ? f.name : `Dr. ${f.name}`} · ${f.speciality}`, 'Waiting in RxFlow → Doctors → Pending approvals', 'You can log visits once HQ approves'], link: { label: 'Open Pending approvals', to: '/doctors/approvals' } });
  };
  const inp = 'w-full bg-transparent outline-none';
  return (
    <>
      <Header title="Add a new doctor" back={back} />
      <div className="flex flex-col gap-3 p-4 text-[13px]">
        <label className="rounded-[10px] border border-line bg-white px-3 py-2"><div className="text-[11px] text-ink-muted">Name</div><input className={inp} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
        <label className="rounded-[10px] border border-line bg-white px-3 py-2"><div className="text-[11px] text-ink-muted">Speciality</div><select className={inp} value={f.speciality} onChange={(e) => setF({ ...f, speciality: e.target.value })}>{SPECIALITIES.map((x) => <option key={x}>{x}</option>)}</select></label>
        <label className="rounded-[10px] border border-line bg-white px-3 py-2"><div className="text-[11px] text-ink-muted">Area ({mr.hq})</div><select className={inp} value={f.area} onChange={(e) => setF({ ...f, area: e.target.value })}>{AREAS[mr.hq].map((x) => <option key={x}>{x}</option>)}</select></label>
        <label className="rounded-[10px] border border-line bg-white px-3 py-2"><div className="text-[11px] text-ink-muted">Clinic phone</div><input className={inp} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></label>
        <div className="rounded-xl bg-blue-soft p-3 text-xs text-blue">New doctors need HQ approval before they count in coverage and sales.</div>
        <button type="button" disabled={f.name.trim().length < 4} onClick={save} className="rounded-xl bg-teal py-3 text-sm font-bold text-white disabled:opacity-40">Send for approval</button>
      </div>
    </>
  );
}

function Done({ s, home, onDone }: P & { s: Extract<Screen, { k: 'done' }> }) {
  const nav = useNavigate();
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
      <div className="grid h-16 w-16 place-items-center rounded-full bg-teal text-white"><Check size={30} /></div>
      <div className="font-display text-xl font-bold">{s.title}</div>
      <div className="flex w-full flex-col gap-1.5 rounded-2xl bg-white p-3.5 text-left text-[13px]">
        <div className="text-[11px] font-bold uppercase tracking-wide text-teal">What RxFlow updated</div>
        {s.lines.map((l) => <div key={l} className="flex gap-2"><span className="text-teal">✓</span><span>{l}</span></div>)}
      </div>
      {s.link && <button type="button" onClick={() => nav(s.link!.to)} className="text-[13px] font-semibold text-blue hover:text-teal">{s.link.label} →</button>}
      <button type="button" onClick={() => { home('plan'); onDone?.(); }} className="w-full rounded-xl bg-teal py-3 text-sm font-bold text-white">Back to today</button>
    </div>
  );
}

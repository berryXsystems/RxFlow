import * as React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { PlayCircle, X } from 'lucide-react';
import { useUI } from '@/store/ui';
import { useStore } from '@/store';

interface Step { route: () => string | null; sel?: string; title: string; body: React.ReactNode; next?: string; action?: () => boolean }

function useSteps(): Step[] {
  const s = useStore.getState;
  const tourOrder = () => { const os = s().db.orders.filter((o) => o.status === 'pending' && o.partyType === 'stockist'); return os.find((o) => o.no === 'ORD-1406') ?? os[0]; };
  const lastImpact = () => Object.keys(s().impacts).slice(-1)[0];
  return [
    { route: () => '/home', sel: '[data-tour="range"]', title: 'Command Center', body: <>One screen answers <b>“How is the business doing?”</b> Pick any period — 7 days, a month, since launch or custom dates — and every number and chart really recalculates.</> },
    { route: () => '/sales', sel: '[data-tour="pipeline"]', title: 'Sales pipeline', body: <>From an MR's order in the CBO app to a bill, a delivery and the money in the bank. Each step is clickable and shows what is stuck.</> },
    { route: () => { const o = tourOrder(); return o ? `/sales/new?order=${o.id}&step=3` : '/sales/new'; }, sel: '[data-tour="confirm-bill"]', title: 'Create a bill', body: <>This bill was prefilled from {(() => { const o = tourOrder(); return o ? `${s().db.mrs.find((m) => m.id === o.mrId)?.name}'s order ${o.no}` : 'an MR order'; })()}: batches picked first-expiry-first, PTS rates, and CGST + SGST because the stockist is in UP. Confirm it — one click updates everything.</>, next: 'Confirm bill', action: () => { const b = document.querySelector<HTMLButtonElement>('[data-tour="confirm-bill"]'); if (b && !b.disabled) { b.click(); return true; } return false; } },
    { route: () => { const id = lastImpact(); return id ? `/sales/confirmed/${id}` : null; }, sel: '[data-tour="updated"]', title: 'What RxFlow updated', body: <>HQ batch stock went down, the stockist's stock went up, their outstanding grew, and the MR got credit towards target — all from that one bill, and all in the audit log.</> },
    { route: () => { const iv = s().db.invoices.slice(-1)[0]; const sid = iv?.partyType === 'stockist' ? iv.partyId : 's1'; return `/stockists/statements?m=2026-12&open=${sid}`; }, title: 'Stockist statement', body: <>The stockist's December statement already includes those units: <b>opening + received − sold = closing</b>. At month end you settle it in one click.</> },
    { route: () => '/mr-app', title: 'The MR logs a sale in CBO', body: <>This is what MRs carry. In the middle phone, tap <b>Save sale</b>: it's a sale via the stockist, so the stockist's stock drops and the sale counts for the MR and the doctor. Works offline too.</> },
    { route: () => '/audit', title: 'Audit log', body: <>Every step you just took is here: the bill, the stock movement, the MR's sale — who did it and when. The log is append-only and can't be edited.</>, next: 'Finish tour' },
  ];
}

export function Tour() {
  const step = useUI((s) => s.tourStep);
  const seen = useUI((s) => s.tourSeen);
  const loggedIn = useUI((s) => s.loggedIn);
  const { setTourStep, dismissTour, startTour, login } = useUI();
  const steps = useSteps();
  const nav = useNavigate();
  const loc = useLocation();
  const [rect, setRect] = React.useState<DOMRect | null>(null);
  const cur = step !== null ? steps[step] : undefined;

  // navigate on step change
  React.useEffect(() => {
    if (step === null || !cur) return;
    if (!loggedIn) login('admin');
    const to = cur.route();
    if (to === null) { setTourStep(step + 1); return; }
    const here = loc.pathname + loc.search;
    if (!here.startsWith(to.split('?')[0]!) || (to.includes('?') && step !== 3)) nav(to);
  }, [step]); // eslint-disable-line react-hooks/exhaustive-deps

  // auto-advance from "create a bill" once the bill is confirmed
  React.useEffect(() => { if (step === 2 && loc.pathname.startsWith('/sales/confirmed/')) setTourStep(3); }, [loc.pathname, step, setTourStep]);

  // track highlighted element
  React.useEffect(() => {
    setRect(null);
    if (!cur?.sel) return;
    let scrolled = false;
    const t = window.setInterval(() => {
      const el = document.querySelector(cur.sel!);
      if (!el) return setRect(null);
      if (!scrolled) { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); scrolled = true; }
      const r = el.getBoundingClientRect();
      setRect((p) => (p && Math.abs(p.top - r.top) < 1 && Math.abs(p.left - r.left) < 1 && Math.abs(p.width - r.width) < 1 && Math.abs(p.height - r.height) < 1 ? p : r));
    }, 120);
    return () => window.clearInterval(t);
  }, [step, cur?.sel, loc.pathname]);

  // offer on first visit
  if (step === null) {
    if (seen || !loggedIn || loc.pathname === '/login') return null;
    return (
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} role="dialog" aria-label="Guided tour offer" className="fixed bottom-20 right-4 z-[60] w-[320px] rounded-2xl bg-teal-deep p-5 text-white shadow-lift md:bottom-6">
        <div className="flex items-center gap-2 text-sm font-bold text-accent"><PlayCircle size={16} /> New here?</div>
        <div className="font-display mt-1.5 text-lg font-bold">Take the 2-minute tour</div>
        <div className="mt-1 text-[13px] text-mint-text">See one bill update stock, stockists, accounts and the MR's target — live.</div>
        <div className="mt-4 flex gap-2"><button type="button" onClick={startTour} className="flex-1 rounded-xl bg-mint py-2.5 text-sm font-bold text-teal-deep hover:bg-white">Start tour</button><button type="button" onClick={dismissTour} className="rounded-xl px-3 text-sm font-semibold text-mint-text hover:text-white">No thanks</button></div>
      </motion.div>
    );
  }
  if (!cur) return null;
  const vw = window.innerWidth, vh = window.innerHeight;
  const mobile = vw < 768;
  const W = 340;
  let pos: React.CSSProperties = { left: 108, bottom: 24 };
  if (rect && !mobile && rect.height > vh * 0.45) {
    pos = rect.left > W + 30 ? { top: Math.max(56, Math.min(rect.top, vh - 280)), left: rect.left - W - 18 } : { left: 108, bottom: 24 };
  } else if (rect && !mobile) {
    const below = rect.bottom + 14 + 230 < vh;
    const left = Math.min(Math.max(12, rect.left + rect.width / 2 - W / 2), vw - W - 12);
    pos = below ? { top: rect.bottom + 14, left } : { top: Math.max(12, rect.top - 14 - 240), left };
  }
  const last = step === steps.length - 1;
  const next = () => {
    if (cur.action && cur.action()) return; // action will move the tour on
    if (last) return dismissTour();
    setTourStep(step + 1);
  };
  return (
    <>
      {rect && <div aria-hidden className="pointer-events-none fixed z-[55] rounded-2xl transition-all duration-300" style={{ top: rect.top - 6, left: rect.left - 6, width: rect.width + 12, height: rect.height + 12, boxShadow: '0 0 0 4px rgba(94,234,212,.9), 0 0 0 9999px rgba(7,43,40,.45)' }} />}
      <AnimatePresence mode="wait">
        <motion.div key={step} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} role="dialog" aria-modal="false" aria-labelledby="tour-title"
          className={mobile ? 'fixed inset-x-3 bottom-20 z-[60] rounded-2xl bg-white p-5 shadow-lift' : 'fixed z-[60] rounded-2xl bg-white p-5 shadow-lift'} style={(mobile ? undefined : { ...pos, width: W }) as never}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wide text-teal">Step {step + 1} of {steps.length}</span>
            <button type="button" aria-label="Skip tour" onClick={dismissTour} className="rounded-lg p-1 text-ink-muted hover:bg-page"><X size={16} /></button>
          </div>
          <div id="tour-title" className="font-display mt-1.5 text-lg font-bold text-ink">{cur.title}</div>
          <div className="mt-1.5 text-sm leading-relaxed text-ink-2">{cur.body}</div>
          <div className="mt-3 flex gap-1">{steps.map((_, i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? 'bg-teal' : 'bg-line'}`} />)}</div>
          <div className="mt-4 flex items-center justify-between">
            <button type="button" onClick={dismissTour} className="text-sm font-semibold text-ink-muted hover:text-ink">Skip tour</button>
            <div className="flex gap-2">
              {step > 0 && <button type="button" onClick={() => setTourStep(step - 1)} className="rounded-xl border border-line px-3.5 py-2 text-sm font-semibold hover:bg-page">Back</button>}
              <button type="button" onClick={next} className="rounded-xl bg-teal px-4 py-2 text-sm font-bold text-white hover:bg-teal-rail">{cur.next ?? 'Next'}</button>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </>
  );
}

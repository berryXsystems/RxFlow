import * as React from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import * as Popover from '@radix-ui/react-popover';
import { motion } from 'framer-motion';
import { Bell, MoreHorizontal, RotateCcw, PlayCircle, LogOut, Search, X, Smartphone } from 'lucide-react';
import { toast } from 'sonner';
import { AREAS, ICONS, fullPath, findScreen, type Area, type BadgeKey } from '@/nav';
import { useD, useDB, useStore } from '@/store';
import { useUI } from '@/store/ui';
import { cn } from '@/lib/utils';
import { Logo, BerryBadge } from './brand';
import { Modal, Button } from './ui';
import { fdate, rupee } from '@/lib/format';

export function DemoRibbon() {
  const startTour = useUI((s) => s.startTour);
  const [confirm, setConfirm] = React.useState(false);
  const reset = useStore((s) => s.reset);
  return (
    <div className="no-print z-40 flex flex-wrap items-center justify-center gap-3 bg-teal-ribbon px-5 py-2 text-[13px] text-mint md:sticky md:top-0 md:h-10 md:flex-nowrap md:py-0">
      <span>You're exploring a live demo with sample data</span>
      <a href="https://www.berryxsystems.com/" target="_blank" rel="noreferrer" className="rounded-full bg-mint px-3 py-1 font-semibold text-teal-ribbon hover:text-teal-ribbon">Book a demo</a>
      <span className="hidden items-center gap-3 sm:flex">
        <button type="button" onClick={startTour} className="inline-flex items-center gap-1 text-mint/80 hover:text-white"><PlayCircle size={14} /> Guided tour</button>
        <button type="button" onClick={() => setConfirm(true)} className="inline-flex items-center gap-1 text-mint/80 hover:text-white"><RotateCcw size={13} /> Reset demo data</button>
      </span>
      <Modal open={confirm} onOpenChange={setConfirm} title="Reset demo data?" sub="Every bill, receipt, sale and approval you made in this browser is removed and the sample data comes back."
        footer={<><Button variant="secondary" onClick={() => setConfirm(false)}>Cancel</Button><Button onClick={() => { reset(); setConfirm(false); toast.success('Demo data reset', { description: 'Back to the original sample data for Demo Life Sciences.' }); }}>Reset data</Button></>}>
        <p className="m-0 text-sm text-ink-muted">This only affects your browser. Nothing is stored on a server.</p>
      </Modal>
    </div>
  );
}

function useBadges(): Record<BadgeKey, number> {
  const D = useD();
  const db = useDB();
  return {
    ordersToBill: D.pendingOrders,
    pendingDoctors: D.pendingDoctors,
    pendingStatements: db.statements.filter((s) => s.status === 'pending').length,
  };
}

function Rail({ active }: { active?: Area }) {
  return (
    <nav aria-label="Main" className="no-print sticky top-10 hidden h-[calc(100vh-2.5rem)] w-[84px] flex-none flex-col items-center gap-1 overflow-y-auto bg-teal-deep px-2.5 py-[18px] md:flex">
      <NavLink to="/home" aria-label="RxFlow home" className="mb-3.5 [@media(max-height:860px)]:mb-2"><Logo size={40} /></NavLink>
      {AREAS.map((a) => (
        <NavLink key={a.id} to={a.base} data-tour={`rail-${a.id}`}
          className={cn('ri flex w-16 flex-none flex-col items-center gap-1 rounded-xl pb-[7px] pt-[9px] text-[10px] font-semibold [@media(max-height:860px)]:gap-0.5 [@media(max-height:860px)]:pb-1 [@media(max-height:860px)]:pt-1.5', a.id === 'settings' && 'mt-auto', active?.id === a.id ? 'bg-teal-rail text-white hover:text-white' : 'text-[#A7CFC9]')}>
          {ICONS[a.id]}
          {a.rail}
        </NavLink>
      ))}
    </nav>
  );
}

function SubMenu({ area }: { area: Area }) {
  const { pathname } = useLocation();
  const badges = useBadges();
  const navigate = useNavigate();
  return (
    <aside aria-label={`${area.title} menu`} className="no-print sticky top-10 hidden max-h-[calc(100vh-2.5rem)] w-[230px] flex-none flex-col gap-1.5 overflow-y-auto border-r border-line bg-white px-4 py-7 lg:flex">
      <div className="px-2.5 pb-3.5">
        <div className="font-display text-xl font-bold">{area.title}</div>
        <div className="mt-1 text-[13px] text-ink-muted">{area.tagline}</div>
      </div>
      {area.cta && (
        <button type="button" data-tour={area.id === 'sales' ? 'new-bill' : undefined} onClick={() => navigate(area.cta!.to)} className="mx-1 mb-3.5 block rounded-xl bg-teal p-3 text-center text-sm font-semibold text-white hover:bg-[#0d6961]">{area.cta.label}</button>
      )}
      {area.items.map((it) => {
        const to = fullPath(area, it);
        const isActive = !it.external && (pathname === to || (it.path && pathname.startsWith(to + '/')));
        const b = typeof it.badge === 'number' ? it.badge : it.badge ? badges[it.badge] : 0;
        return (
          <React.Fragment key={it.label}>
            {it.divider && <div className="mx-2 my-2.5 h-px bg-line" />}
            <NavLink to={to} end className={cn('sn flex items-center justify-between rounded-[10px] px-3 py-2.5 text-sm', isActive ? 'bg-mint-soft font-semibold text-teal' : 'text-ink-2')}>
              {it.label}
              {b > 0 && <span className={cn('rounded-full px-2 py-px text-xs font-bold', it.badgeTone === 'amber' ? 'bg-amber-soft text-amber' : 'bg-blue-soft text-blue')}>{b}</span>}
            </NavLink>
          </React.Fragment>
        );
      })}
    </aside>
  );
}

function MobileSubMenu({ area }: { area: Area }) {
  const { pathname } = useLocation();
  const badges = useBadges();
  return (
    <div className="no-print -mx-4 mb-5 sm:-mx-6 lg:hidden">
      <div className="px-4 pb-2 sm:px-6"><span className="font-display text-lg font-bold">{area.title}</span></div>
      <div className="scroll-x flex gap-2 px-4 sm:px-6">
        {area.cta && <NavLink to={area.cta.to} className="flex-none whitespace-nowrap rounded-full bg-teal px-3.5 py-2 text-[13px] font-semibold text-white hover:text-white">{area.cta.label}</NavLink>}
        {area.items.map((it) => {
          const to = fullPath(area, it);
          const active = !it.external && pathname === to;
          const b = typeof it.badge === 'number' ? 0 : it.badge ? badges[it.badge] : 0;
          return (
            <NavLink key={it.label} to={to} end className={cn('flex-none whitespace-nowrap rounded-full border px-3.5 py-2 text-[13px] font-semibold', active ? 'border-teal bg-mint-soft text-teal' : 'border-line bg-white text-ink-2')}>
              {it.label}{b > 0 && <span className="ml-1.5 text-amber">{b}</span>}
            </NavLink>
          );
        })}
      </div>
    </div>
  );
}

function BottomBar({ active }: { active?: Area }) {
  const [more, setMore] = React.useState(false);
  const main = ['home', 'sales', 'stockists', 'field'];
  const rest = AREAS.filter((a) => !main.includes(a.id));
  return (
    <>
      <nav aria-label="Main" className="no-print fixed inset-x-0 bottom-0 z-40 flex justify-around border-t border-white/10 bg-teal-deep px-1 pb-[max(6px,env(safe-area-inset-bottom))] pt-1.5 md:hidden">
        {AREAS.filter((a) => main.includes(a.id)).map((a) => (
          <NavLink key={a.id} to={a.base} className={cn('flex w-16 flex-col items-center gap-0.5 rounded-xl py-1.5 text-[10px] font-semibold', active?.id === a.id ? 'bg-teal-rail text-white hover:text-white' : 'text-[#A7CFC9]')}>
            {ICONS[a.id]}{a.rail}
          </NavLink>
        ))}
        <button type="button" onClick={() => setMore(true)} className={cn('flex w-16 flex-col items-center gap-0.5 rounded-xl py-1.5 text-[10px] font-semibold', active && !main.includes(active.id) ? 'bg-teal-rail text-white' : 'text-[#A7CFC9]')}>
          <MoreHorizontal size={20} />More
        </button>
      </nav>
      {more && (
        <div className="fixed inset-0 z-50 bg-black/30 md:hidden" onClick={() => setMore(false)}>
          <div className="absolute inset-x-0 bottom-0 rounded-t-[22px] bg-teal-deep p-4 pb-8" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between text-white"><span className="font-display font-bold">All areas</span><button aria-label="Close" onClick={() => setMore(false)}><X size={20} /></button></div>
            <div className="grid grid-cols-4 gap-2">
              {rest.map((a) => (
                <NavLink key={a.id} to={a.base} onClick={() => setMore(false)} className={cn('flex flex-col items-center gap-1 rounded-xl py-3 text-[11px] font-semibold', active?.id === a.id ? 'bg-teal-rail text-white' : 'text-[#A7CFC9]')}>
                  {ICONS[a.id]}{a.rail}
                </NavLink>
              ))}
              <NavLink to="/mr-app" onClick={() => setMore(false)} className="flex flex-col items-center gap-1 rounded-xl py-3 text-[11px] font-semibold text-[#A7CFC9]">{ICONS.phone}CBO app</NavLink>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function GlobalSearch() {
  const db = useDB();
  const D = useD();
  const navigate = useNavigate();
  const [q, setQ] = React.useState('');
  const [open, setOpen] = React.useState(false);
  const results = React.useMemo(() => {
    const n = q.trim().toLowerCase();
    if (n.length < 2) return [];
    const out: { kind: string; label: string; sub: string; to: string }[] = [];
    for (const iv of [...db.invoices].reverse()) if (iv.no.toLowerCase().includes(n)) { out.push({ kind: 'Bill', label: iv.no, sub: `${D.partyName(iv.partyId)} · ${rupee(iv.total)} · ${fdate(iv.date)}`, to: `/sales/invoices?open=${iv.id}` }); if (out.length > 3) break; }
    for (const p of db.products) if (p.name.toLowerCase().includes(n)) out.push({ kind: 'Product', label: p.name, sub: `${D.hqStock.get(p.id) ?? 0} units at HQ · PTS ₹${p.pts}`, to: `/inventory/products?open=${p.id}` });
    for (const s of db.stockists) if (s.name.toLowerCase().includes(n)) out.push({ kind: 'Party', label: s.name, sub: `${s.city} · outstanding ${rupee(D.outstanding.get(s.id) ?? 0)}`, to: `/stockists/list?open=${s.id}` });
    for (const d of db.doctors) if (d.name.toLowerCase().includes(n)) out.push({ kind: 'Doctor', label: d.name, sub: `${d.speciality} · ${d.area}, ${d.hq}`, to: `/doctors?open=${d.id}` });
    for (const m of db.mrs) if (m.name.toLowerCase().includes(n)) out.push({ kind: 'MR', label: m.name, sub: `${m.hq} HQ`, to: `/field/performance?open=${m.id}` });
    return out.slice(0, 9);
  }, [q, db, D]);
  return (
    <Popover.Root open={open && results.length > 0} onOpenChange={setOpen}>
      <Popover.Anchor asChild>
        <label className="flex min-w-0 flex-[1_1_auto] items-center gap-2 rounded-xl bg-field sm:flex-[0_1_420px] px-3.5 py-[11px] text-sm text-ink-muted">
          <Search size={16} aria-hidden />
          <input aria-label="Search" value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} placeholder="Search bills, products, parties, doctors…" className="w-full border-0 bg-transparent text-ink outline-none" />
        </label>
      </Popover.Anchor>
      <Popover.Portal>
        <Popover.Content align="start" sideOffset={6} onOpenAutoFocus={(e) => e.preventDefault()} className="z-50 w-[min(460px,calc(100vw-32px))] rounded-2xl border border-line bg-white p-2 shadow-lift">
          {results.map((r, i) => (
            <button key={i} type="button" onClick={() => { navigate(r.to); setOpen(false); setQ(''); }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-mint-hover">
              <span className="w-16 flex-none text-xs font-bold uppercase tracking-wide text-teal">{r.kind}</span>
              <span className="min-w-0"><span className="block truncate text-sm font-semibold">{r.label}</span><span className="block truncate text-xs text-ink-muted">{r.sub}</span></span>
            </button>
          ))}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

function UserMenu() {
  const { role, logout, startTour } = useUI();
  const navigate = useNavigate();
  const label = role === 'manager' ? { i: 'VT', n: 'Vikas T.', r: 'Sales Manager' } : { i: 'AD', n: 'Admin', r: 'Owner' };
  return (
    <Popover.Root>
      <Popover.Trigger aria-label="Account menu" className="flex h-10 w-10 items-center justify-center rounded-full bg-blue text-sm font-bold text-white">{label.i}</Popover.Trigger>
      <Popover.Portal>
        <Popover.Content align="end" sideOffset={8} className="z-50 w-64 rounded-2xl border border-line bg-white p-2 shadow-lift">
          <div className="px-3 py-2"><div className="font-semibold">{label.n}</div><div className="text-xs text-ink-muted">{label.r} · Demo Life Sciences</div></div>
          <div className="my-1 h-px bg-line" />
          <button type="button" onClick={startTour} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm hover:bg-mint-hover"><PlayCircle size={16} /> Take the guided tour</button>
          <button type="button" onClick={() => navigate('/mr-app')} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm hover:bg-mint-hover"><Smartphone size={16} /> Open the CBO app</button>
          <button type="button" onClick={() => { logout(); navigate('/login'); }} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm hover:bg-mint-hover"><LogOut size={16} /> Switch role</button>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

export function TopHeader() {
  const navigate = useNavigate();
  const D = useD();
  const n = D.pendingOrders + D.pendingDoctors;
  return (
    <header className="no-print flex items-center justify-between gap-3 border-b border-line bg-white px-4 py-4 sm:px-10">
      <GlobalSearch />
      <div className="flex flex-none items-center gap-3">
        <span className="hidden sm:inline-flex"><BerryBadge /></span>
        <button type="button" aria-label={`Notifications: ${n}`} onClick={() => navigate('/home/attention')} className="relative flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-white text-ink-2 hover:border-teal">
          <Bell size={18} />
          {n > 0 && <span className="absolute -right-1 -top-1 rounded-full bg-amber px-1.5 text-[10px] font-bold text-white">{n}</span>}
        </button>
        <UserMenu />
      </div>
    </header>
  );
}

export function AppShell() {
  const { pathname } = useLocation();
  const found = findScreen(pathname);
  const area = found?.area;
  const isHome = area?.id === 'home';
  React.useEffect(() => {
    window.scrollTo(0, 0);
    const t = found?.item?.title || area?.title;
    document.title = t ? `${t} · RxFlow` : 'RxFlow — Pharma ERP & Field Force | BerryX Systems';
  }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="min-h-screen bg-page pb-20 md:pb-0">
      <DemoRibbon />
      <div className="flex">
        <Rail active={area} />
        <div className="flex min-w-0 flex-1 flex-col">
          {isHome && <TopHeader />}
          <div className="flex min-w-0 flex-1">
            {area && <SubMenu area={area} />}
            <main id="main" className={cn('min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-10', isHome ? 'lg:py-10' : 'lg:py-9')}>
              {area && <MobileSubMenu area={area} />}
              <motion.div key={pathname} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22, ease: 'easeOut' }}
                className={cn('flex flex-col gap-6', isHome ? 'max-w-[1240px] gap-7' : 'max-w-[1100px]')}>
                <Outlet />
              </motion.div>
            </main>
          </div>
        </div>
      </div>
      <BottomBar active={area} />
    </div>
  );
}

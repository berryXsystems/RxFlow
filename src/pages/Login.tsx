import { useNavigate } from 'react-router-dom';
import { Check } from 'lucide-react';
import { useUI, type Role } from '@/store/ui';
import { useStore } from '@/store';
import { Logo, BerryBadgeFull } from '@/components/brand';
import { cn } from '@/lib/utils';

const ROLES: { role: Role; title: string; sub: string; bg: string; fg: string; to: string; icon: JSX.Element }[] = [
  {
    role: 'admin', title: 'Admin / Owner', sub: 'Full view: billing, stock, accounts, insights', bg: '#E6F4F1', fg: '#0F766E', to: '/home',
    icon: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></svg>,
  },
  {
    role: 'manager', title: 'Sales Manager', sub: 'Team targets, stockists and doctor coverage', bg: '#EAF4FB', fg: '#0369A1', to: '/sales',
    icon: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M3 3v18h18" /><path d="m7 14 4-4 3 3 5-6" /></svg>,
  },
  {
    role: 'mr', title: 'Medical Rep (MR)', sub: 'Opens the CBO mobile app view', bg: '#FDF6EC', fg: '#B45309', to: '/mr-app',
    icon: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="7" y="2" width="10" height="20" rx="2" /><path d="M11 18h2" /></svg>,
  },
];

export default function Login() {
  const navigate = useNavigate();
  const { login, startTour } = useUI();
  const dispatch = useStore((s) => s.dispatch);
  const go = (r: (typeof ROLES)[number]) => {
    login(r.role);
    const by = r.role === 'mr' ? { name: 'Rahul Mishra', initials: 'RM', role: 'MR' } : r.role === 'manager' ? { name: 'Vikas T.', initials: 'VT', role: 'Manager' } : { name: 'Admin', initials: 'AD', role: 'Owner' };
    dispatch('login', { channel: r.role === 'mr' ? 'CBO app · demo' : 'Web · demo' }, { by });
    navigate(r.to);
  };
  return (
    <div className="flex min-h-screen flex-wrap bg-[#F6F9FB] text-ink">
      <section className="flex flex-[1_1_520px] flex-col gap-10 bg-teal px-6 py-10 text-white sm:px-16 sm:py-14">
        <div className="flex items-center gap-3">
          <Logo size={44} light />
          <div className="font-display text-[26px] font-extrabold tracking-[-0.4px]">RxFlow</div>
        </div>
        <div className="max-w-[520px]">
          <h1 className="font-display m-0 text-[32px] font-bold leading-[1.12] tracking-[-1px] sm:text-[44px]">Billing, stock, stockists, doctors and field force — in one flow.</h1>
          <p className="mt-[18px] text-[17px] leading-[1.55] text-mint-text">One platform for pharma companies, built to replace separate billing software, accounts books and MR tracking apps.</p>
        </div>
        <div className="flex max-w-[480px] flex-col gap-3.5">
          {[
            ['Bill once, everything updates', ' — stock, stockist ledgers and receivables move together.'],
            ['CBO app for MRs', ' — day plans, doctor visits, gifts and sales, even offline.'],
            ['Smart insights', ' — reorder, expiry and collection alerts before they cost you.'],
          ].map(([b, t]) => (
            <div key={b} className="flex items-start gap-3">
              <span className="flex h-7 w-7 flex-none items-center justify-center rounded-lg bg-white/[.14]"><Check size={16} strokeWidth={2.5} /></span>
              <span className="text-[15px] leading-normal"><b>{b}</b>{t}</span>
            </div>
          ))}
        </div>
        <div className="mt-auto text-[13px] text-[#B7E9DF]">This demo uses sample data for a fictional company.</div>
      </section>
      <section className="flex flex-[1_1_520px] flex-col justify-center gap-7 px-6 py-10 sm:px-16 sm:py-14">
        <div>
          <h2 className="font-display m-0 text-[30px] font-bold tracking-[-0.5px]">Explore the demo</h2>
          <p className="mt-2 text-base text-ink-muted">Choose a role to start. No sign-up needed.</p>
        </div>
        <div className="flex max-w-[520px] flex-col gap-3.5">
          {ROLES.map((r, i) => (
            <button key={r.role} type="button" onClick={() => go(r)}
              className={cn('flex items-center gap-4 rounded-2xl bg-white px-5 py-[18px] text-left text-ink transition-shadow hover:shadow-lift', i === 0 ? 'border-2 border-teal shadow-[0_6px_20px_rgba(15,118,110,.12)]' : 'border border-line')}>
              <span className="flex h-12 w-12 flex-none items-center justify-center rounded-[14px]" style={{ background: r.bg, color: r.fg }}>{r.icon}</span>
              <span className="flex-1"><span className="block text-[17px] font-bold">{r.title}</span><span className="text-sm text-ink-muted">{r.sub}</span></span>
              <span className="font-bold" style={{ color: r.fg }}>→</span>
            </button>
          ))}
        </div>
        <button type="button" onClick={() => { go(ROLES[0]!); startTour(); }} className="self-start bg-transparent py-2.5 text-[15px] font-semibold text-teal">▶ Take the 2-minute guided tour</button>
        <BerryBadgeFull />
      </section>
    </div>
  );
}

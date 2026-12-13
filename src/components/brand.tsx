export function Logo({ size = 40, light }: { size?: number; light?: boolean }) {
  return light ? (
    <svg width={size} height={size} viewBox="0 0 36 36" aria-hidden="true"><rect width="36" height="36" rx="10" fill="#FFFFFF" /><rect x="7" y="13" width="22" height="10" rx="5" fill="none" stroke="#0F766E" strokeWidth="2" transform="rotate(-30 18 18)" /><path d="M18 11.5v13" stroke="#14B8A6" strokeWidth="2" transform="rotate(-30 18 18)" /></svg>
  ) : (
    <svg width={size} height={size} viewBox="0 0 36 36" role="img" aria-label="RxFlow"><rect width="36" height="36" rx="11" fill="#14B8A6" /><rect x="7" y="13" width="22" height="10" rx="5" fill="none" stroke="#FFFFFF" strokeWidth="2.2" transform="rotate(-30 18 18)" /><path d="M18 11.5v13" stroke="#FFFFFF" strokeWidth="2.2" transform="rotate(-30 18 18)" /></svg>
  );
}

/** Gold-on-black is reserved for the BerryX badge only. */
export function BerryBadge({ size = 'sm' }: { size?: 'sm' | 'md' }) {
  return (
    <a href="https://www.berryxsystems.com/" target="_blank" rel="noreferrer"
      className={size === 'sm' ? 'whitespace-nowrap rounded-full bg-[#111111] px-3.5 py-[7px] text-xs font-bold text-gold hover:text-gold' : 'whitespace-nowrap rounded-full bg-[#111111] px-4 py-2 text-[13px] font-bold text-gold hover:text-gold'}>
      Powered by BerryX Systems
    </a>
  );
}

export function BerryBadgeFull() {
  return (
    <a href="https://www.berryxsystems.com/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2.5 self-start rounded-full bg-[#111111] py-2 pl-2.5 pr-4">
      <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13" r="8" fill="none" stroke="#C9A227" strokeWidth="2" /><path d="M9 10l6 6M15 10l-6 6" stroke="#C9A227" strokeWidth="2" /><path d="M12 5c1-2 3-3 5-3" stroke="#C9A227" strokeWidth="2" fill="none" /></svg>
      <span className="text-[13px] text-[#BDBDBD]">Powered by <b className="text-gold">BerryX Systems</b></span>
    </a>
  );
}

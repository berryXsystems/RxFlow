import { format } from 'date-fns';

/** The demo company launched on 1 Jul 2026; "today" is fixed at 13 Dec 2026. */
export const LAUNCH = new Date(2026, 6, 1);
export const TODAY = new Date(2026, 11, 13);
export const TODAY_ISO = '2026-12-13';
/** Seeded activity runs until 19:30 on "today"; anything the visitor does is stamped later that evening. */
const SEED_END_MIN = 19 * 60 + 30;
let last = SEED_END_MIN;

/** Monotonic demo clock: never earlier than `prev` (the last recorded action, which survives reloads). */
export function demoNow(prev?: string): string {
  if (prev?.startsWith('2026-12-13T')) {
    const pm = Number(prev.slice(11, 13)) * 60 + Number(prev.slice(14, 16));
    if (pm > last) last = pm;
  }
  const r = new Date();
  let m = r.getHours() * 60 + r.getMinutes();
  if (m <= last) m = Math.min(last + 1, 23 * 60 + 59);
  last = m;
  const d = new Date(2026, 11, 13, Math.floor(m / 60), m % 60);
  return format(d, "yyyy-MM-dd'T'HH:mm");
}
export const iso = (d: Date) => format(d, "yyyy-MM-dd'T'HH:mm");
export const isoDay = (d: Date) => format(d, 'yyyy-MM-dd');

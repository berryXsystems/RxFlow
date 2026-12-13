import { addDays, differenceInCalendarDays, format, parseISO, startOfMonth, addMonths, max as dmax } from 'date-fns';
import { LAUNCH, TODAY } from './clock';
import { useUI, type RangeKey } from '@/store/ui';

export interface Bucket { label: string; from: string; to: string }
export interface Range {
  key: RangeKey;
  from: string; // yyyy-MM-dd inclusive
  to: string;
  prevFrom: string;
  prevTo: string;
  days: number;
  label: string;
  short: string;
  buckets: Bucket[];
  hasPrev: boolean;
}

const f = (d: Date) => format(d, 'yyyy-MM-dd');

function labelFor(from: Date, to: Date) {
  const sameMonth = from.getMonth() === to.getMonth() && from.getFullYear() === to.getFullYear();
  const sameYear = from.getFullYear() === to.getFullYear();
  if (sameMonth) return `${format(from, 'd')} – ${format(to, 'd MMM yyyy')}`;
  if (sameYear) return `${format(from, 'd MMM')} – ${format(to, 'd MMM yyyy')}`;
  return `${format(from, 'd MMM yyyy')} – ${format(to, 'd MMM yyyy')}`;
}

function bucketsFor(from: Date, to: Date): Bucket[] {
  const days = differenceInCalendarDays(to, from) + 1;
  const out: Bucket[] = [];
  if (days <= 10) {
    for (let d = from; d <= to; d = addDays(d, 1)) out.push({ label: format(d, out.length === 0 || d.getDate() === 1 ? 'd MMM' : 'd'), from: f(d), to: f(d) });
    return out;
  }
  if (days <= 20) {
    const step = 2;
    for (let d = to; d >= from; d = addDays(d, -step)) {
      const s = dmax([addDays(d, -step + 1), from]);
      out.unshift({ label: '', from: f(s), to: f(d) });
    }
    out.forEach((b, i) => (b.label = format(parseISO(b.to), i === 0 || parseISO(b.to).getDate() <= 2 ? 'd MMM' : 'd')));
    return out;
  }
  if (days <= 75) {
    const step = days <= 35 ? Math.ceil(days / 5) : 7;
    for (let d = to; d >= from; d = addDays(d, -step)) {
      const s = addDays(d, -(step - 1));
      out.unshift({ label: '', from: f(dmax([s, from])), to: f(d) });
    }
    // fold a short leading stub into the next bucket
    if (out.length > 1 && differenceInCalendarDays(parseISO(out[0]!.to), parseISO(out[0]!.from)) < 4) {
      out[1]!.from = out[0]!.from;
      out.shift();
    }
    let lastMonth = -1;
    out.forEach((b) => {
      const d = parseISO(b.from);
      b.label = format(d, d.getMonth() !== lastMonth ? 'd MMM' : 'd');
      lastMonth = d.getMonth();
    });
    return out;
  }
  for (let m = startOfMonth(from); m <= to; m = addMonths(m, 1)) {
    const end = addDays(addMonths(m, 1), -1);
    out.push({ label: format(m, 'MMM'), from: f(dmax([m, from])), to: f(end > to ? to : end) });
  }
  return out;
}

export function computeRange(key: RangeKey, customFrom: string, customTo: string): Range {
  let from: Date;
  let to = TODAY;
  if (key === 'd7') from = addDays(TODAY, -6);
  else if (key === 'd15') from = addDays(TODAY, -14);
  else if (key === 'm1') from = addDays(TODAY, -29);
  else if (key === 'm2') from = addDays(TODAY, -60);
  else if (key === 'all') from = LAUNCH;
  else {
    from = parseISO(customFrom);
    to = parseISO(customTo);
    if (from > to) [from, to] = [to, from];
    if (from < LAUNCH) from = LAUNCH;
    if (to > TODAY) to = TODAY;
  }
  const days = differenceInCalendarDays(to, from) + 1;
  const prevTo = addDays(from, -1);
  const prevFrom = addDays(prevTo, -(days - 1));
  const label = key === 'all' ? 'Jul 2026 (launch) – today' : key === 'custom' ? `${labelFor(from, to)} (custom)` : labelFor(from, to);
  const short = { d7: '7D', d15: '15D', m1: '1M', m2: '2M', all: 'Since start', custom: 'Custom' }[key];
  return { key, from: f(from), to: f(to), prevFrom: f(prevFrom), prevTo: f(prevTo), days, label, short, buckets: bucketsFor(from, to), hasPrev: key !== 'all' && prevTo >= LAUNCH };
}

export function useRange(): Range {
  const { range, customFrom, customTo } = useUI();
  return computeRange(range, customFrom, customTo);
}

/** Is an ISO date/datetime inside [from, to] (date part)? */
export const inRange = (iso: string, from: string, to: string) => {
  const d = iso.slice(0, 10);
  return d >= from && d <= to;
};

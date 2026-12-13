import { format, parseISO } from 'date-fns';

const inr0 = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
const inr2 = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** ₹1,24,500 */
export const rupee = (n: number) => `${n < 0 ? '−' : ''}₹${inr0.format(Math.abs(Math.round(n)))}`;
/** ₹1,948.80 */
export const rupee2 = (n: number) => `${n < 0 ? '−' : ''}₹${inr2.format(Math.abs(n))}`;
/** ₹48.6 L · ₹2.31 Cr · ₹84,200 */
export const lakh = (n: number) => {
  const a = Math.abs(n);
  const s = n < 0 ? '−' : '';
  if (a >= 1e7) return `${s}₹${(a / 1e7).toFixed(2)} Cr`;
  if (a >= 1e5) return `${s}₹${(a / 1e5).toFixed(1)} L`;
  return `${s}₹${inr0.format(Math.round(a))}`;
};
export const num = (n: number) => inr0.format(Math.round(n));
export const pct = (n: number, d = 0) => `${n.toFixed(d)}%`;

const toDate = (d: string | Date) => (typeof d === 'string' ? parseISO(d) : d);
/** 13 Dec 2026 */
export const fdate = (d: string | Date) => format(toDate(d), 'd MMM yyyy');
export const fdateShort = (d: string | Date) => format(toDate(d), 'd MMM');
export const ftime = (d: string | Date) => format(toDate(d), 'hh:mm a');
export const fdatetime = (d: string | Date) => format(toDate(d), 'd MMM yyyy, hh:mm a');
export const fmonth = (d: string | Date) => format(toDate(d), 'MMM yyyy');
export const fexp = (d: string | Date) => format(toDate(d), 'MM/yy');

export const initials = (name: string) =>
  name
    .replace(/^Dr\.\s*/, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');

export const delta = (cur: number, prev: number) => {
  if (!prev) return { text: 'new', up: true };
  const p = ((cur - prev) / prev) * 100;
  return { text: `${p >= 0 ? '▲' : '▼'} ${Math.abs(p).toFixed(1)}%`, up: p >= 0 };
};

import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
export const sum = <T,>(arr: T[], f: (x: T) => number) => arr.reduce((a, x) => a + f(x), 0);
export const groupBy = <T,>(arr: T[], f: (x: T) => string) => {
  const m: Record<string, T[]> = {};
  for (const x of arr) (m[f(x)] ||= []).push(x);
  return m;
};
export const round2 = (n: number) => Math.round(n * 100) / 100;

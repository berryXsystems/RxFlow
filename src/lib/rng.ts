/** Deterministic PRNG (mulberry32) so the demo data is identical on every load. */
export function makeRng(seed: number) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (lo: number, hi: number) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: <T,>(arr: T[]) => arr[Math.floor(next() * arr.length)]!,
    chance: (p: number) => next() < p,
    weighted: <T,>(arr: T[], w: number[]) => {
      const total = w.reduce((x, y) => x + y, 0);
      let r = next() * total;
      for (let i = 0; i < arr.length; i++) {
        r -= w[i]!;
        if (r <= 0) return arr[i]!;
      }
      return arr[arr.length - 1]!;
    },
    shuffle: <T,>(arr: T[]) => {
      const a2 = [...arr];
      for (let i = a2.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [a2[i], a2[j]] = [a2[j]!, a2[i]!];
      }
      return a2;
    },
  };
}
export type Rng = ReturnType<typeof makeRng>;

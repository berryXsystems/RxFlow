import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { buildSeed } from '@/data/seed';
import type { DB } from '@/data/types';
import { apply, type Action, type Actor } from './reducer';
import { derive } from './derive';
import { demoNow } from '@/lib/clock';
import { useUI } from './ui';

export interface BillImpact {
  invoiceId: string;
  batches: { productId: string; batchNo: string; before: number; after: number }[];
  stockist?: { name: string; units: number; products: number; before: number; after: number };
  outstanding: { before: number; after: number; due: string };
  mr: { name: string; hq: string; before: number; after: number; pctBefore: number; pctAfter: number };
  orderNos: string[];
  orderMeta?: { mrName: string; time: string };
  ts: string;
  by: string;
}

type Payload<T extends Action['type']> = Extract<Action, { type: T }>['p'];

interface State {
  db: DB;
  journal: Action[];
  impacts: Record<string, BillImpact>;
  version: number;
  dispatch: <T extends Action['type']>(type: T, p: Payload<T>, opts?: { by?: Actor }) => DB;
  confirmBill: (p: Payload<'confirmBill'>) => BillImpact;
  reset: () => void;
}

const SEED = buildSeed();
const VERSION = 1;

export function actorFromSession(): Actor {
  const role = useUI.getState().role;
  if (role === 'manager') return { name: 'Vikas T.', initials: 'VT', role: 'Manager' };
  if (role === 'mr') return { name: 'Rahul Mishra', initials: 'RM', role: 'MR' };
  return { name: 'Admin', initials: 'AD', role: 'Owner' };
}

function replay(journal: Action[]): DB {
  let db = SEED;
  for (const a of journal) db = apply(db, a);
  return db;
}

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      db: SEED,
      journal: [],
      impacts: {},
      version: VERSION,
      dispatch: (type, p, opts) => {
        const action = { type, p, ts: demoNow(get().journal[get().journal.length - 1]?.ts), by: opts?.by ?? actorFromSession() } as unknown as Action;
        const db = apply(get().db, action);
        set({ db, journal: [...get().journal, action] });
        return db;
      },
      confirmBill: (p) => {
        const before = get().db;
        const B = derive(before);
        const mrBefore = B.mrMonth.get(p.mrId)!;
        const after = get().dispatch('confirmBill', p);
        const A = derive(after);
        const inv = after.invoices[after.invoices.length - 1]!;
        const mr = A.mr.get(p.mrId)!;
        const mrAfter = A.mrMonth.get(p.mrId)!;
        const perBatch = new Map<string, number>();
        p.items.forEach((it) => perBatch.set(it.batchId, (perBatch.get(it.batchId) ?? 0) + it.qty));
        const orderNos = p.orderIds.map((id) => before.orders.find((o) => o.id === id)?.no ?? '').filter(Boolean);
        const firstOrder = before.orders.find((o) => o.id === p.orderIds[0]);
        const units = p.items.reduce((s, x) => s + x.qty, 0);
        const impact: BillImpact = {
          invoiceId: inv.id,
          batches: [...perBatch.entries()].map(([bid, q]) => {
            const b = B.batch.get(bid)!;
            return { productId: b.productId, batchNo: b.batchNo, before: b.hqQty, after: b.hqQty - q };
          }),
          stockist: p.partyType === 'stockist' ? {
            name: B.partyName(p.partyId), units, products: new Set(p.items.map((x) => x.productId)).size,
            before: B.stockistUnits.get(p.partyId) ?? 0, after: A.stockistUnits.get(p.partyId) ?? 0,
          } : undefined,
          outstanding: { before: B.outstanding.get(p.partyId) ?? 0, after: A.outstanding.get(p.partyId) ?? 0, due: inv.dueDate },
          mr: { name: mr.name, hq: mr.hq, before: mrBefore.primary, after: mrAfter.primary, pctBefore: mrBefore.pct, pctAfter: mrAfter.pct },
          orderNos,
          orderMeta: firstOrder ? { mrName: B.mr.get(firstOrder.mrId)?.name ?? '', time: firstOrder.date } : undefined,
          ts: inv.date,
          by: inv.createdBy,
        };
        set({ impacts: { ...get().impacts, [inv.id]: impact } });
        return impact;
      },
      reset: () => set({ db: SEED, journal: [], impacts: {} }),
    }),
    {
      name: 'rxflow-demo',
      version: VERSION,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ journal: s.journal, impacts: s.impacts }),
      merge: (persisted, current) => {
        const p = persisted as Partial<State> | undefined;
        if (!p?.journal?.length) return { ...current, impacts: p?.impacts ?? {} };
        try {
          return { ...current, journal: p.journal, impacts: p.impacts ?? {}, db: replay(p.journal) };
        } catch {
          return { ...current, journal: [], impacts: {} };
        }
      },
    },
  ),
);

export const useDB = () => useStore((s) => s.db);
export const useD = () => derive(useStore((s) => s.db));
export const useDispatch = () => useStore((s) => s.dispatch);

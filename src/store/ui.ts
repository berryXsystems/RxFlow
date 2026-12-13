import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type RangeKey = 'd7' | 'd15' | 'm1' | 'm2' | 'all' | 'custom';
export type Role = 'admin' | 'manager' | 'mr';

interface UI {
  range: RangeKey;
  customFrom: string;
  customTo: string;
  role: Role;
  loggedIn: boolean;
  tourSeen: boolean;
  tourStep: number | null;
  setRange: (r: RangeKey) => void;
  setCustom: (from: string, to: string) => void;
  login: (r: Role) => void;
  logout: () => void;
  startTour: () => void;
  setTourStep: (n: number | null) => void;
  dismissTour: () => void;
}

export const useUI = create<UI>()(
  persist(
    (set) => ({
      range: 'm1',
      customFrom: '2026-12-01',
      customTo: '2026-12-13',
      role: 'admin',
      loggedIn: false,
      tourSeen: false,
      tourStep: null,
      setRange: (range) => set({ range }),
      setCustom: (customFrom, customTo) => set({ customFrom, customTo, range: 'custom' }),
      login: (role) => set({ role, loggedIn: true }),
      logout: () => set({ loggedIn: false }),
      startTour: () => set({ tourStep: 0, tourSeen: true }),
      setTourStep: (tourStep) => set({ tourStep }),
      dismissTour: () => set({ tourStep: null, tourSeen: true }),
    }),
    { name: 'rxflow-ui', partialize: (s) => ({ range: s.range, customFrom: s.customFrom, customTo: s.customTo, role: s.role, loggedIn: s.loggedIn, tourSeen: s.tourSeen }) },
  ),
);

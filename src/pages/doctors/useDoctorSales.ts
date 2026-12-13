import * as React from 'react';
import { useDB } from '@/store';
import { inRange } from '@/lib/range';

/** Doctor-wise sales = secondary (via stockist) + direct HQ bills to the doctor. */
export function useDoctorSales(from: string, to: string) {
  const db = useDB();
  return React.useMemo(() => {
    const m = new Map<string, { via: number; direct: number; units: number }>();
    const get = (id: string) => m.get(id) ?? (m.set(id, { via: 0, direct: 0, units: 0 }), m.get(id)!);
    for (const s of db.secondary) if (inRange(s.date, from, to)) { const x = get(s.doctorId); x.via += s.value; x.units += s.units; }
    for (const i of db.invoices) if (i.partyType === 'doctor' && i.status === 'open' && inRange(i.date, from, to)) { const x = get(i.partyId); x.direct += i.total; x.units += i.items.reduce((a, it) => a + it.qty, 0); }
    return m;
  }, [db, from, to]);
}

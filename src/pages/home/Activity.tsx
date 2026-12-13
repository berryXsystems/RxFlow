import * as React from 'react';
import { useDB } from '@/store';
import { useRange, inRange } from '@/lib/range';
import { DateRangeControl } from '@/components/DateRange';
import { PageHeader, Chips, Section, Empty, Pill, type Tone } from '@/components/ui';
import { fdate, ftime } from '@/lib/format';
import { groupBy } from '@/lib/utils';
import type { AuditArea } from '@/data/types';

export const AREA_TONE: Record<AuditArea, Tone> = {
  Billing: 'teal', Inventory: 'amber', Accounts: 'violet', Doctors: 'blue', Masters: 'slate', Stockists: 'green', Field: 'blue', Login: 'slate', Reports: 'violet', System: 'slate',
};

export default function Activity() {
  const db = useDB();
  const r = useRange();
  const [area, setArea] = React.useState<'all' | AuditArea>('all');
  const rows = db.audit.filter((a) => a.kind !== 'login' && a.who !== 'RxFlow (auto)' && inRange(a.ts, r.from, r.to) && (area === 'all' || a.area === area)).slice().reverse();
  const days = groupBy(rows.slice(0, 400), (a) => a.ts.slice(0, 10));
  return (
    <>
      <PageHeader crumb="Command Center / What happened" title="What happened in this period" sub={<>Showing <b className="text-ink">{r.label}</b> · {rows.length.toLocaleString('en-IN')} events</>} right={<DateRangeControl />} />
      <Chips value={area} onChange={setArea} options={[{ value: 'all', label: 'Everything' }, ...(['Billing', 'Accounts', 'Inventory', 'Stockists', 'Doctors', 'Field', 'Masters'] as AuditArea[]).map((a) => ({ value: a, label: a }))]} />
      <Section pad={false}>
        {rows.length === 0 ? <Empty title="Nothing happened in this period" sub="Try a wider date range." /> : (
          <div className="divide-y divide-line-soft">
            {Object.entries(days).map(([d, items]) => (
              <div key={d} className="px-5 py-4">
                <div className="mb-2 text-xs font-bold uppercase tracking-wide text-ink-muted">{fdate(d)} · {items.length}</div>
                <div className="flex flex-col gap-2">
                  {items.map((a) => (
                    <div key={a.id} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm">
                      <span className="w-16 flex-none text-ink-muted">{ftime(a.ts)}</span>
                      <Pill tone={AREA_TONE[a.area]}>{a.area}</Pill>
                      <span className="font-semibold">{a.action}</span>
                      <span>{a.target}</span>
                      <span className="text-ink-muted">· {a.change} · {a.who}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
            {rows.length > 400 && <div className="px-5 py-4 text-sm text-ink-muted">Showing the latest 400 events. See the full trail in Audit.</div>}
          </div>
        )}
      </Section>
    </>
  );
}

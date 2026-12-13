import * as React from 'react';
import { format, parseISO } from 'date-fns';
import { useDB } from '@/store';
import { statementFor, reportedSold } from '@/store/derive';
import { DataTable, type Col } from '@/components/DataTable';
import { PageHeader, Pill, Chips, Kpi, KpiGrid } from '@/components/ui';
import { num } from '@/lib/format';

const MONTHS = ['2026-08', '2026-09', '2026-10', '2026-11'];

export default function Reconciliation() {
  const db = useDB();
  const [month, setMonth] = React.useState('2026-11');
  const rows = db.stockists.filter((s) => s.onboarded.slice(0, 7) <= month).map((s) => {
    const logged = statementFor(db, s.id, month).tot.sold;
    const reported = reportedSold(s.id, month, logged);
    const gap = reported - logged;
    const pct = logged ? (gap / logged) * 100 : 0;
    return { s, logged, reported, gap, pct };
  });
  const status = (r: (typeof rows)[number]) => (r.gap === 0 ? { l: 'Matched', t: 'green' as const } : r.pct < 4 ? { l: 'Small gap', t: 'blue' as const } : { l: 'Check with MR', t: 'amber' as const });
  const cols: Col<(typeof rows)[number]>[] = [
    { key: 'n', header: 'Stockist', th: true, value: (r) => r.s.name },
    { key: 'l', header: 'Logged by MRs (CBO)', align: 'right', value: (r) => r.logged, render: (r) => num(r.logged) },
    { key: 'r', header: 'Reported by stockist', align: 'right', value: (r) => r.reported, render: (r) => num(r.reported) },
    { key: 'g', header: 'Not logged', align: 'right', value: (r) => r.gap, render: (r) => (r.gap ? <b className="text-amber">{num(r.gap)} ({r.pct.toFixed(1)}%)</b> : '—') },
    { key: 's', header: 'Status', value: (r) => status(r).l, render: (r) => <Pill tone={status(r).t}>{status(r).l}</Pill> },
  ];
  const tl = rows.reduce((a, r) => a + r.logged, 0);
  const tr = rows.reduce((a, r) => a + r.reported, 0);
  return (
    <>
      <PageHeader crumb="Stockists / Reconciliation" title="Secondary sales reconciliation" sub="Units MRs logged in the CBO app vs what each stockist reports in their month-end sheet" />
      <Chips value={month} onChange={setMonth} options={MONTHS.map((m) => ({ value: m, label: format(parseISO(`${m}-01`), 'MMM yyyy') }))} />
      <KpiGrid min={200}>
        <Kpi size="md" label="Logged by MRs" value={num(tl)} note="units sold to doctors" tone="plain" />
        <Kpi size="md" label="Reported by stockists" value={num(tr)} note="units" tone="plain" />
        <Kpi size="md" label="Match rate" value={`${tr ? ((tl / tr) * 100).toFixed(1) : '100'}%`} note={`${rows.filter((r) => r.gap === 0).length} of ${rows.length} fully matched`} tone="green" />
      </KpiGrid>
      <DataTable rows={rows} cols={cols} rowKey={(r) => r.s.id} exportName={`Secondary reconciliation ${month}`} exportArea="Stockists" />
      <div className="text-[13px] text-ink-muted">Gaps are usually walk-in sales that no MR logged. Ask the MR to log them in CBO so doctor-wise sales stay complete.</div>
    </>
  );
}

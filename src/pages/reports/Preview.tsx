import * as React from 'react';
import { Download, FileText, CalendarClock } from 'lucide-react';
import { useDB, useD } from '@/store';
import { useRange } from '@/lib/range';
import { exportExcel, exportPDF } from '@/lib/export';
import { Button, Progress } from '@/components/ui';
import { fdate } from '@/lib/format';
import { fmtCell, type Report } from './registry';

export function ReportPreview({ report, onSchedule, limit = 12 }: { report: Report; onSchedule?: () => void; limit?: number }) {
  const db = useDB();
  const D = useD();
  const r = useRange();
  const { cols, rows } = React.useMemo(() => report.build(db, D, r.from, r.to), [report, db, D, r.from, r.to]);
  const [all, setAll] = React.useState(false);
  const shown = all ? rows : rows.slice(0, limit);
  const period = `${fdate(r.from)} – ${fdate(r.to)}`;
  const ecols = cols.map((c) => ({ header: c.header, value: (x: (typeof rows)[number]) => (c.pct ? `${c.value(x)}%` : c.value(x)) }));
  return (
    <section className="cd overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-[18px]">
        <div><h2 className="font-display text-lg font-semibold">Preview · {report.name}</h2><div className="mt-0.5 text-[13px] text-ink-muted">{period} · all HQs · {rows.length.toLocaleString('en-IN')} rows</div></div>
        <div className="flex flex-wrap gap-2">
          {onSchedule && <Button variant="secondary" size="sm" onClick={onSchedule}><CalendarClock size={15} /> Schedule</Button>}
          <Button variant="secondary" size="sm" onClick={() => exportPDF(report.name, period, ecols, rows)}><FileText size={15} /> Export PDF</Button>
          <Button size="sm" onClick={() => exportExcel(`${report.name} ${r.from} to ${r.to}`, [{ name: report.name, cols: ecols, rows }], { what: report.name, area: 'Reports' })}><Download size={15} /> Export Excel</Button>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="t w-full min-w-[600px] text-sm">
          <thead><tr>{cols.map((c, i) => <th key={c.header} scope="col" className={`border-b border-line bg-thead px-3.5 py-[11px] text-xs font-semibold uppercase tracking-[.4px] text-ink-muted ${i === 0 ? 'pl-5 text-left' : c.align === 'right' ? 'text-right' : 'text-left'}`}>{c.header}</th>)}</tr></thead>
          <tbody>
            {shown.map((x, k) => (
              <tr key={k}>{cols.map((c, i) => i === 0
                ? <th key={c.header} scope="row" className="border-b border-line-soft py-[13px] pl-5 pr-3.5 text-left font-semibold">{fmtCell(c, x)}</th>
                : <td key={c.header} className={`border-b border-line-soft px-3.5 py-[13px] ${c.align === 'right' ? 'text-right' : ''}`}>{c.pct ? <div className="flex items-center justify-end gap-2"><div className="w-24"><Progress value={Number(c.value(x))} /></div><span className="w-10 text-[13px] font-semibold">{fmtCell(c, x)}</span></div> : fmtCell(c, x)}</td>)}</tr>
            ))}
            {!rows.length && <tr><td colSpan={cols.length} className="px-5 py-10 text-center text-ink-muted">No data in this period. Try a longer date range.</td></tr>}
          </tbody>
        </table>
      </div>
      {rows.length > limit && <button type="button" onClick={() => setAll(!all)} className="w-full border-t border-line-soft py-3 text-sm font-semibold text-teal hover:bg-mint-hover">{all ? 'Show less' : `Show all ${rows.length.toLocaleString('en-IN')} rows`}</button>}
    </section>
  );
}

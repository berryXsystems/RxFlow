import * as React from 'react';
import { Search, Download, FileText } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button, Empty, Select } from './ui';
import { exportExcel, exportPDF } from '@/lib/export';
import type { AuditArea } from '@/data/types';

export interface Col<T> {
  key: string;
  header: string;
  value?: (r: T) => string | number;
  render?: (r: T) => React.ReactNode;
  align?: 'left' | 'right';
  width?: string;
  th?: boolean;
  noExport?: boolean;
  muted?: boolean;
}
export interface Filter<T> { key: string; label: string; options: { value: string; label: string }[]; test: (r: T, v: string) => boolean }

export function DataTable<T>({
  rows, cols, rowKey, search, searchPlaceholder = 'Search…', filters = [], onRowClick, exportName, exportArea = 'Reports', title, sub, right,
  pageSize = 25, minWidth = 640, emptyTitle = 'Nothing here yet', emptySub, pdf, footer,
}: {
  rows: T[]; cols: Col<T>[]; rowKey: (r: T) => string; search?: (r: T) => string; searchPlaceholder?: string; filters?: Filter<T>[];
  onRowClick?: (r: T) => void; exportName?: string; exportArea?: AuditArea; title?: React.ReactNode; sub?: React.ReactNode; right?: React.ReactNode;
  pageSize?: number; minWidth?: number; emptyTitle?: string; emptySub?: string; pdf?: boolean; footer?: React.ReactNode;
}) {
  const [q, setQ] = React.useState('');
  const [fv, setFv] = React.useState<Record<string, string>>({});
  const [limit, setLimit] = React.useState(pageSize);
  const filtered = React.useMemo(() => {
    const needle = q.trim().toLowerCase();
    return rows.filter((r) => {
      if (needle && search && !search(r).toLowerCase().includes(needle)) return false;
      for (const f of filters) {
        const v = fv[f.key];
        if (v && v !== 'all' && !f.test(r, v)) return false;
      }
      return true;
    });
  }, [rows, q, fv, filters, search]);
  React.useEffect(() => setLimit(pageSize), [q, fv, pageSize]);
  const exportCols = cols.filter((c) => !c.noExport).map((c) => ({ header: c.header, value: (r: T) => (c.value ? c.value(r) : '') }));
  const shown = filtered.slice(0, limit);

  return (
    <section className="min-w-0 rounded-[22px] bg-white shadow-card">
      {(title || exportName || search || filters.length > 0) && (
        <div className="flex flex-col gap-3 px-5 py-[18px]">
          {(title || exportName || right) && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                {title && <h2 className="font-display m-0 text-lg font-bold">{title}</h2>}
                {sub && <div className="mt-0.5 text-[13px] text-ink-muted">{sub}</div>}
              </div>
              <div className="flex flex-wrap gap-2">
                {right}
                {exportName && pdf && (
                  <Button variant="secondary" icon={<FileText size={15} />} onClick={() => exportPDF(exportName, `${filtered.length} rows`, exportCols, filtered)}>Export PDF</Button>
                )}
                {exportName && (
                  <Button variant={pdf ? 'primary' : 'secondary'} icon={<Download size={15} />} onClick={() => exportExcel(exportName, [{ name: 'Data', cols: exportCols, rows: filtered }], { what: exportName, area: exportArea })}>
                    Export Excel
                  </Button>
                )}
              </div>
            </div>
          )}
          {(search || filters.length > 0) && (
            <div className="flex flex-wrap items-center gap-2">
              {search && (
                <label className="flex min-w-[220px] flex-1 items-center gap-2 rounded-xl bg-field px-3.5 py-2.5 text-sm text-ink-muted">
                  <Search size={16} aria-hidden />
                  <input aria-label="Search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={searchPlaceholder} className="w-full border-0 bg-transparent text-ink outline-none" />
                </label>
              )}
              {filters.map((f) => (
                <Select key={f.key} ariaLabel={f.label} value={fv[f.key] ?? 'all'} onChange={(v) => setFv({ ...fv, [f.key]: v })} className="w-auto min-w-[150px] py-2.5"
                  options={[{ value: 'all', label: f.label }, ...f.options]} />
              ))}
              <span className="ml-auto text-[13px] text-ink-muted">{filtered.length.toLocaleString('en-IN')} {filtered.length === 1 ? 'row' : 'rows'}</span>
            </div>
          )}
        </div>
      )}
      {filtered.length === 0 ? (
        <Empty title={emptyTitle} sub={emptySub ?? (q || Object.values(fv).some((v) => v && v !== 'all') ? 'Try a different search or clear the filters.' : undefined)} />
      ) : (
        <div className="overflow-x-auto">
          <table className="t w-full text-sm" style={{ minWidth }}>
            <thead>
              <tr>
                {cols.map((c, i) => (
                  <th key={c.key} scope="col" style={{ width: c.width }}
                    className={cn('whitespace-nowrap border-b border-line bg-thead px-3.5 py-[11px] text-xs font-semibold uppercase tracking-[.4px] text-ink-muted', c.align === 'right' ? 'text-right' : 'text-left', i === 0 && 'pl-5', i === cols.length - 1 && 'pr-5')}>
                    {c.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr key={rowKey(r)} onClick={onRowClick ? () => onRowClick(r) : undefined} className={onRowClick ? 'cursor-pointer' : undefined}
                  tabIndex={onRowClick ? 0 : undefined} onKeyDown={onRowClick ? (e) => { if (e.key === 'Enter') onRowClick(r); } : undefined}>
                  {cols.map((c, i) => {
                    const content = c.render ? c.render(r) : c.value ? c.value(r) : null;
                    const cls = cn('border-b border-line-soft px-3.5 py-[13px] align-middle', c.align === 'right' && 'text-right', i === 0 && 'pl-5', i === cols.length - 1 && 'pr-5', c.muted && 'text-ink-muted');
                    return c.th ? <th key={c.key} scope="row" className={cn(cls, 'text-left font-semibold')}>{content}</th> : <td key={c.key} className={cls}>{content}</td>;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {filtered.length > limit && (
        <div className="flex justify-center border-t border-line-soft p-3">
          <Button variant="ghost" onClick={() => setLimit(limit + pageSize * 2)}>Show more ({(filtered.length - limit).toLocaleString('en-IN')} more)</Button>
        </div>
      )}
      {footer}
    </section>
  );
}

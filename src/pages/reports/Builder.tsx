import * as React from 'react';
import { format, parseISO } from 'date-fns';
import { Download, FileText } from 'lucide-react';
import { useDB, useD } from '@/store';
import { useRange, inRange } from '@/lib/range';
import { exportExcel, exportPDF } from '@/lib/export';
import { DateRangeControl } from '@/components/DateRange';
import { PageHeader, Section, Field, Select, Button, BarRow } from '@/components/ui';
import { rupee, fdate } from '@/lib/format';
import { HQ_OPTS } from '@/lib/biz';

type Src = 'primary' | 'secondary' | 'visits' | 'receipts';
type By = 'product' | 'hq' | 'mr' | 'stockist' | 'doctor' | 'month' | 'day';
interface Fact { date: string; productId?: string; hq: string; mrId: string; partyId?: string; doctorId?: string; value: number; units: number }

export default function Builder() {
  const db = useDB();
  const D = useD();
  const r = useRange();
  const [src, setSrc] = React.useState<Src>('primary');
  const [by, setBy] = React.useState<By>('product');
  const [hq, setHq] = React.useState('all');
  const [measure, setMeasure] = React.useState<'value' | 'units' | 'count'>('value');
  const facts: Fact[] = React.useMemo(() => {
    const out: Fact[] = [];
    if (src === 'primary') for (const i of db.invoices) { if (i.status !== 'open' || !inRange(i.date, r.from, r.to)) continue; for (const it of i.items) out.push({ date: i.date, productId: it.productId, hq: D.partyCity(i.partyId), mrId: i.mrId, partyId: i.partyId, doctorId: i.partyType === 'doctor' ? i.partyId : undefined, value: it.qty * it.rate * (1 - it.disc / 100) * (1 + (D.product.get(it.productId)?.gst ?? 12) / 100), units: it.qty }); }
    if (src === 'secondary') for (const s of db.secondary) { if (!inRange(s.date, r.from, r.to)) continue; for (const it of s.items) out.push({ date: s.date, productId: it.productId, hq: D.partyCity(s.stockistId), mrId: s.mrId, partyId: s.stockistId, doctorId: s.doctorId, value: it.qty * it.ptr * (1 - it.disc / 100), units: it.qty }); }
    if (src === 'visits') for (const v of db.visits) { if (!inRange(v.date, r.from, r.to)) continue; out.push({ date: v.date, hq: D.mr.get(v.mrId)?.hq ?? '', mrId: v.mrId, doctorId: v.doctorId, value: 0, units: 1 }); }
    if (src === 'receipts') for (const x of db.receipts) { if (!inRange(x.date, r.from, r.to)) continue; out.push({ date: x.date, hq: D.partyCity(x.partyId), mrId: D.stockist.get(x.partyId)?.mrId ?? D.doctor.get(x.partyId)?.mrId ?? '', partyId: x.partyId, value: x.amount, units: 0 }); }
    return out.filter((f) => hq === 'all' || f.hq === hq);
  }, [db, D, src, r.from, r.to, hq]);
  const keyOf = (f: Fact): [string, string] | null => {
    switch (by) {
      case 'product': return f.productId ? [f.productId, D.product.get(f.productId)?.name ?? ''] : null;
      case 'hq': return [f.hq, f.hq];
      case 'mr': return [f.mrId, D.mr.get(f.mrId)?.name ?? '—'];
      case 'stockist': return f.partyId && D.stockist.has(f.partyId) ? [f.partyId, D.partyName(f.partyId)] : null;
      case 'doctor': return f.doctorId ? [f.doctorId, D.doctor.get(f.doctorId)?.name ?? ''] : null;
      case 'month': return [f.date.slice(0, 7), format(parseISO(`${f.date.slice(0, 7)}-01`), 'MMM yyyy')];
      case 'day': return [f.date.slice(0, 10), fdate(f.date)];
    }
  };
  const map = new Map<string, { label: string; value: number; units: number; count: number }>();
  for (const f of facts) { const k = keyOf(f); if (!k) continue; const x = map.get(k[0]) ?? { label: k[1], value: 0, units: 0, count: 0 }; x.value += f.value; x.units += f.units; x.count += 1; map.set(k[0], x); }
  const rows = [...map.entries()].map(([k, x]) => ({ k, ...x })).sort((a, b) => (by === 'month' || by === 'day' ? a.k.localeCompare(b.k) : b[measure] - a[measure]));
  const max = Math.max(1, ...rows.map((x) => x[measure]));
  const mLabel = { value: src === 'receipts' ? 'Amount' : 'Value', units: src === 'visits' ? 'Visits' : 'Units', count: 'Entries' }[measure];
  const fmtV = (v: number) => (measure === 'value' ? rupee(v) : Math.round(v).toLocaleString('en-IN'));
  const byLabel = { product: 'Product', hq: 'HQ', mr: 'MR', stockist: 'Stockist', doctor: 'Doctor', month: 'Month', day: 'Day' }[by];
  const srcLabel = { primary: 'Primary sales (bills)', secondary: 'Secondary sales', visits: 'Doctor visits', receipts: 'Receipts' }[src];
  const title = `${srcLabel} by ${byLabel}`;
  const ecols = [{ header: byLabel, value: (x: (typeof rows)[number]) => x.label }, { header: mLabel, value: (x: (typeof rows)[number]) => Math.round(x[measure]) }];
  const validBy: By[] = src === 'visits' ? ['mr', 'doctor', 'hq', 'month', 'day'] : src === 'receipts' ? ['stockist', 'hq', 'mr', 'month', 'day'] : ['product', 'hq', 'mr', 'stockist', 'doctor', 'month', 'day'];
  React.useEffect(() => { if (!validBy.includes(by)) setBy(validBy[0]!); if (src === 'visits') setMeasure('units'); else if (src === 'receipts') setMeasure('value'); }, [src]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <PageHeader crumb="Reports / Custom report builder" title="Custom report builder" sub="Pick the data, how to group it and what to measure — then export" right={<DateRangeControl />} />
      <Section>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Data"><Select value={src} onChange={(v) => setSrc(v as Src)} options={[{ value: 'primary', label: 'Primary sales (bills)' }, { value: 'secondary', label: 'Secondary sales' }, { value: 'visits', label: 'Doctor visits' }, { value: 'receipts', label: 'Receipts' }]} /></Field>
          <Field label="Group rows by"><Select value={by} onChange={(v) => setBy(v as By)} options={validBy.map((b) => ({ value: b, label: { product: 'Product', hq: 'HQ', mr: 'MR', stockist: 'Stockist', doctor: 'Doctor', month: 'Month', day: 'Day' }[b] }))} /></Field>
          <Field label="Measure"><Select value={measure} onChange={(v) => setMeasure(v as 'value' | 'units' | 'count')} options={(src === 'visits' ? ['units'] : src === 'receipts' ? ['value', 'count'] : ['value', 'units', 'count']).map((x) => ({ value: x, label: x === 'value' ? (src === 'receipts' ? 'Amount (₹)' : 'Value (₹)') : x === 'units' ? (src === 'visits' ? 'Visits' : 'Units') : 'Entries' }))} /></Field>
          <Field label="Filter HQ"><Select value={hq} onChange={setHq} options={[{ value: 'all', label: 'All HQs' }, ...HQ_OPTS]} /></Field>
        </div>
      </Section>
      <Section title={title} right={<div className="flex gap-2"><Button size="sm" variant="secondary" onClick={() => exportPDF(title, `${fdate(r.from)} – ${fdate(r.to)}${hq !== 'all' ? ` · ${hq}` : ''}`, ecols, rows)}><FileText size={15} /> PDF</Button><Button size="sm" onClick={() => exportExcel(title, [{ name: 'Report', cols: ecols, rows }], { what: `Custom: ${title}`, area: 'Reports' })}><Download size={15} /> Excel</Button></div>}>
        <div className="mt-4 flex flex-col gap-3">
          {rows.slice(0, 25).map((x) => <BarRow key={x.k} label={x.label} value={fmtV(x[measure])} pct={(x[measure] / max) * 100} />)}
          {rows.length > 25 && <div className="text-[13px] text-ink-muted">+ {rows.length - 25} more rows in the export</div>}
          {!rows.length && <div className="py-6 text-center text-ink-muted">No data for these choices. Try a longer date range.</div>}
        </div>
      </Section>
    </>
  );
}

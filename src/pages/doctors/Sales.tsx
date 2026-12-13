import { useD, useDB } from '@/store';
import { useRange } from '@/lib/range';
import { DataTable, type Col } from '@/components/DataTable';
import { DateRangeControl } from '@/components/DateRange';
import { PageHeader, Kpi, KpiGrid, Drawer, Stat } from '@/components/ui';
import { lakh, num, rupee } from '@/lib/format';
import { mrName, HQ_OPTS } from '@/lib/biz';
import { useOpenParam } from '@/lib/hooks';
import { inRange } from '@/lib/range';
import { useDoctorSales } from './useDoctorSales';

export default function DoctorSales() {
  const db = useDB();
  const D = useD();
  const r = useRange();
  const [open, setOpen] = useOpenParam();
  const sales = useDoctorSales(r.from, r.to);
  const rows = [...sales.entries()].map(([id, x]) => ({ d: D.doctor.get(id)!, ...x, total: x.via + x.direct })).filter((x) => x.d).sort((a, b) => b.total - a.total);
  const cols: Col<(typeof rows)[number]>[] = [
    { key: 'r', header: '#', muted: true, value: (x) => rows.indexOf(x) + 1 },
    { key: 'n', header: 'Doctor', th: true, value: (x) => x.d.name, render: (x) => <div><div>{x.d.name}</div><div className="text-xs font-normal text-ink-muted">{x.d.speciality} · {x.d.hq}</div></div> },
    { key: 'mr', header: 'MR', value: (x) => mrName(D, x.d.mrId) },
    { key: 'v', header: 'Via stockist', align: 'right', value: (x) => Math.round(x.via), render: (x) => rupee(x.via) },
    { key: 'dr', header: 'Direct from HQ', align: 'right', value: (x) => Math.round(x.direct), render: (x) => (x.direct ? rupee(x.direct) : '—') },
    { key: 'u', header: 'Units', align: 'right', value: (x) => x.units, render: (x) => num(x.units) },
    { key: 't', header: 'Total', align: 'right', value: (x) => Math.round(x.total), render: (x) => <b>{rupee(x.total)}</b> },
  ];
  const sel = open ? rows.find((x) => x.d.id === open) : undefined;
  const byProduct = new Map<string, number>();
  if (sel) {
    db.secondary.filter((s) => s.doctorId === sel.d.id && inRange(s.date, r.from, r.to)).forEach((s) => s.items.forEach((i) => byProduct.set(i.productId, (byProduct.get(i.productId) ?? 0) + i.qty)));
    db.invoices.filter((i) => i.partyId === sel.d.id && inRange(i.date, r.from, r.to)).forEach((i) => i.items.forEach((it) => byProduct.set(it.productId, (byProduct.get(it.productId) ?? 0) + it.qty)));
  }
  const via = rows.reduce((a, x) => a + x.via, 0);
  const direct = rows.reduce((a, x) => a + x.direct, 0);
  return (
    <>
      <PageHeader crumb="Doctors / Doctor-wise sales" title="Doctor-wise sales" sub="What each doctor's prescriptions moved, via stockists or direct from HQ" right={<DateRangeControl />} />
      <KpiGrid min={200}>
        <Kpi size="md" label="Doctors with sales" value={num(rows.length)} note="in this period" tone="plain" />
        <Kpi size="md" label="Via stockists" value={lakh(via)} note="logged by MRs" tone="plain" />
        <Kpi size="md" label="Direct from HQ" value={lakh(direct)} note="doctor bills" tone="plain" />
      </KpiGrid>
      <DataTable rows={rows} cols={cols} rowKey={(x) => x.d.id} onRowClick={(x) => setOpen(x.d.id)} exportName="Doctor-wise sales" exportArea="Doctors" pdf search={(x) => `${x.d.name} ${x.d.speciality}`}
        filters={[{ key: 'hq', label: 'All HQs', options: HQ_OPTS, test: (x, v) => x.d.hq === v }, { key: 'mr', label: 'All MRs', options: db.mrs.map((m) => ({ value: m.id, label: m.name })), test: (x, v) => x.d.mrId === v }]} />
      <Drawer open={!!sel} onOpenChange={(v) => !v && setOpen(null)} title={sel?.d.name ?? ''} sub={sel ? `${sel.d.speciality} · ${mrName(D, sel.d.mrId)}` : ''}>
        {sel && (
          <div className="flex flex-col gap-5">
            <div className="grid grid-cols-2 gap-3"><Stat label="Via stockist" value={rupee(sel.via)} /><Stat label="Direct from HQ" value={rupee(sel.direct)} /></div>
            <div className="flex flex-col divide-y divide-line-soft text-sm">{[...byProduct.entries()].sort((a, b) => b[1] - a[1]).map(([pid, q]) => <div key={pid} className="flex justify-between py-2"><span>{D.product.get(pid)?.name}</span><b>{num(q)} units</b></div>)}</div>
          </div>
        )}
      </Drawer>
    </>
  );
}

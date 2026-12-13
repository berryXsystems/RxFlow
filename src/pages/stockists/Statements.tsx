import * as React from 'react';
import { useSearchParams } from 'react-router-dom';
import { format, parseISO } from 'date-fns';
import { toast } from 'sonner';
import { useDB, useD, useDispatch } from '@/store';
import { statementFor } from '@/store/derive';
import { DataTable, type Col } from '@/components/DataTable';
import { PageHeader, Pill, Drawer, Button, Chips, Stat } from '@/components/ui';
import { fdate, num } from '@/lib/format';
import { useOpenParam } from '@/lib/hooks';

const MONTHS = ['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12'];

export default function Statements() {
  const db = useDB();
  const D = useD();
  const dispatch = useDispatch();
  const [sp] = useSearchParams();
  const [month, setMonth] = React.useState(sp.get('m') ?? '2026-11');
  const [open, setOpen] = useOpenParam();
  const inProgress = month === '2026-12';
  const rows = db.stockists.filter((s) => s.onboarded.slice(0, 7) <= month).map((s) => {
    const st = statementFor(db, s.id, month);
    const rec = db.statements.find((x) => x.stockistId === s.id && x.month === month);
    return { s, tot: st.tot, status: inProgress ? 'running' : rec?.status ?? 'pending', rec };
  });
  const cols: Col<(typeof rows)[number]>[] = [
    { key: 'n', header: 'Stockist', th: true, value: (r) => r.s.name, render: (r) => <div><div>{r.s.name}</div><div className="text-xs font-normal text-ink-muted">{r.s.city}</div></div> },
    { key: 'o', header: 'Opening', align: 'right', value: (r) => r.tot.opening, render: (r) => num(r.tot.opening) },
    { key: 'r', header: '+ Received', align: 'right', value: (r) => r.tot.received, render: (r) => <span className="text-green">+{num(r.tot.received)}</span> },
    { key: 's', header: '− Sold', align: 'right', value: (r) => r.tot.sold, render: (r) => <span className="text-red">−{num(r.tot.sold)}</span> },
    { key: 'rt', header: '− Returned', align: 'right', value: (r) => r.tot.returned, render: (r) => (r.tot.returned ? `−${num(r.tot.returned)}` : '—') },
    { key: 'c', header: '= Closing', align: 'right', value: (r) => r.tot.closing, render: (r) => <b>{num(r.tot.closing)}</b> },
    { key: 'st', header: 'Status', value: (r) => r.status, render: (r) => <Pill tone={r.status === 'settled' ? 'green' : r.status === 'running' ? 'slate' : 'amber'}>{r.status === 'settled' ? `Settled ${r.rec?.settledOn ? fdate(r.rec.settledOn) : ''}` : r.status === 'running' ? 'Month in progress' : 'To settle'}</Pill> },
  ];
  const cur = open ? rows.find((r) => r.s.id === open) : undefined;
  const detail = cur ? statementFor(db, cur.s.id, month) : undefined;
  const settle = (sid: string) => {
    dispatch('settleStatement', { stockistId: sid, month });
    toast.success('Statement settled', { description: `${D.partyName(sid)} · ${format(parseISO(`${month}-01`), 'MMM yyyy')}` });
  };
  const pending = rows.filter((r) => r.status === 'pending');
  return (
    <>
      <PageHeader crumb="Stockists / Month-end statements" title="Month-end statements" sub="Opening + received − sold − returned = closing, in units, for every stockist"
        right={pending.length > 0 && <Button onClick={() => pending.forEach((r) => settle(r.s.id))}>Settle all {pending.length}</Button>} />
      <Chips value={month} onChange={setMonth} options={MONTHS.map((m) => ({ value: m, label: format(parseISO(`${m}-01`), 'MMM yyyy') }))} />
      <DataTable rows={rows} cols={cols} rowKey={(r) => r.s.id} onRowClick={(r) => setOpen(r.s.id)} exportName={`Stockist statements ${month}`} exportArea="Stockists" pdf
        filters={[{ key: 'st', label: 'All statuses', options: [{ value: 'settled', label: 'Settled' }, { value: 'pending', label: 'To settle' }], test: (r, v) => r.status === v }]} />
      <Drawer wide open={!!cur} onOpenChange={(v) => !v && setOpen(null)} title={cur?.s.name ?? ''} sub={`Statement · ${format(parseISO(`${month}-01`), 'MMMM yyyy')}`}
        footer={cur?.status === 'pending' ? <Button onClick={() => settle(cur.s.id)}>Settle statement</Button> : undefined}>
        {cur && detail && (
          <div className="flex flex-col gap-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Stat label="Opening" value={num(detail.tot.opening)} /><Stat label="+ Received" value={num(detail.tot.received)} sub="bills from HQ" />
              <Stat label="− Sold" value={num(detail.tot.sold + detail.tot.returned)} sub="to doctors + returns" /><Stat label="= Closing" value={num(detail.tot.closing)} />
            </div>
            <table className="t w-full text-sm">
              <thead><tr className="text-xs text-ink-muted">{['Product', 'Opening', 'Received', 'Sold', 'Returned', 'Closing'].map((h, i) => <th key={h} className={`border-b border-line py-2 font-semibold ${i ? 'text-right' : 'text-left'}`}>{h}</th>)}</tr></thead>
              <tbody>{detail.lines.map((l) => (
                <tr key={l.productId}><td className="border-b border-line-soft py-2">{D.product.get(l.productId)?.name}</td><td className="border-b border-line-soft py-2 text-right">{num(l.opening)}</td><td className="border-b border-line-soft py-2 text-right text-green">+{num(l.received)}</td><td className="border-b border-line-soft py-2 text-right text-red">−{num(l.sold)}</td><td className="border-b border-line-soft py-2 text-right">{l.returned ? `−${l.returned}` : '—'}</td><td className="border-b border-line-soft py-2 text-right font-semibold">{num(l.closing)}</td></tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </Drawer>
    </>
  );
}

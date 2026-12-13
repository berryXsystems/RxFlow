import * as React from 'react';
import { toast } from 'sonner';
import { useDB, useD, useDispatch } from '@/store';
import { DataTable, type Col } from '@/components/DataTable';
import { PageHeader, Progress, Drawer, Stat, Button, Field, Input, DL, Pill } from '@/components/ui';
import { lakh, rupee, fdate } from '@/lib/format';
import { useOpenParam } from '@/lib/hooks';
import { HQ_OPTS } from '@/lib/biz';

export default function Performance() {
  const db = useDB();
  const D = useD();
  const dispatch = useDispatch();
  const [open, setOpen] = useOpenParam();
  const rows = db.mrs.map((m) => {
    const mm = D.mrMonth.get(m.id)!;
    const visits = db.visits.filter((v) => v.mrId === m.id && v.date >= '2026-12-01');
    const docs = db.doctors.filter((d) => d.mrId === m.id && d.status === 'approved').length;
    return { m, ...mm, visits: visits.length, sales: visits.filter((v) => v.outcome === 'sale').length, docs, perDay: visits.length / 11 };
  }).sort((a, b) => b.pct - a.pct);
  const cols: Col<(typeof rows)[number]>[] = [
    { key: 'm', header: 'MR', th: true, value: (x) => x.m.name, render: (x) => <div><div>{x.m.name}</div><div className="text-xs font-normal text-ink-muted">{x.m.hq} · {x.m.manager}</div></div> },
    { key: 't', header: 'Target (Dec)', align: 'right', value: (x) => x.m.target, render: (x) => lakh(x.m.target) },
    { key: 'p', header: 'Primary billed', align: 'right', value: (x) => Math.round(x.primary), render: (x) => <b>{lakh(x.primary)}</b> },
    { key: 'pct', header: 'Achieved', value: (x) => Math.round(x.pct), render: (x) => <div className="flex min-w-[130px] items-center gap-2"><Progress value={x.pct} color={x.pct >= 60 ? '#0F766E' : x.pct >= 45 ? '#B45309' : '#B91C1C'} /><span className="text-[13px] font-semibold">{Math.round(x.pct)}%</span></div> },
    { key: 's', header: 'Secondary', align: 'right', value: (x) => Math.round(x.secondary), render: (x) => lakh(x.secondary) },
    { key: 'v', header: 'Visits / day', align: 'right', value: (x) => x.perDay.toFixed(1) },
    { key: 'c', header: 'Doctors', align: 'right', value: (x) => x.docs },
  ];
  const sel = open ? rows.find((x) => x.m.id === open) : undefined;
  const [target, setTarget] = React.useState(0);
  React.useEffect(() => { if (sel) setTarget(sel.m.target); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <PageHeader crumb="Field Force / MR performance & targets" title="MR performance & targets" sub="December month to date (1–13 Dec) · target % counts bills credited to the MR" />
      <DataTable rows={rows} cols={cols} rowKey={(x) => x.m.id} onRowClick={(x) => setOpen(x.m.id)} exportName="MR performance" exportArea="Field" pdf search={(x) => `${x.m.name} ${x.m.hq}`} filters={[{ key: 'hq', label: 'All HQs', options: HQ_OPTS, test: (x, v) => x.m.hq === v }]} />
      <Drawer open={!!sel} onOpenChange={(v) => !v && setOpen(null)} title={sel?.m.name ?? ''} sub={sel ? `${sel.m.hq} HQ · reports to ${sel.m.manager}` : ''}
        footer={sel && target !== sel.m.target ? <Button onClick={() => { dispatch('updateMR', { id: sel.m.id, target }); toast.success('Target updated', { description: `${sel.m.name}: ${rupee(sel.m.target)} → ${rupee(target)}` }); }}>Save target</Button> : undefined}>
        {sel && (
          <div className="flex flex-col gap-5">
            <div className="grid grid-cols-2 gap-3"><Stat label="Achieved" value={`${Math.round(sel.pct)}%`} sub={`${lakh(sel.primary)} of ${lakh(sel.m.target)}`} /><Stat label="Visits this month" value={String(sel.visits)} sub={`${sel.sales} with a sale`} /></div>
            <DL rows={[['Status', sel.m.status === 'active' ? <Pill tone="green">Active</Pill> : <Pill tone="red">Not started</Pill>], ['Phone', sel.m.phone], ['Device', sel.m.device], ['Joined', fdate(sel.m.joined)], ['Secondary this month', rupee(sel.secondary)]]} />
            <Field label="Monthly target (₹)" hint="Changing the target is recorded in the audit log."><Input type="number" step={5000} value={target} onChange={(e) => setTarget(Number(e.target.value))} /></Field>
          </div>
        )}
      </Drawer>
    </>
  );
}

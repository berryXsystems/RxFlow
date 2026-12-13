import * as React from 'react';
import { toast } from 'sonner';
import { useDB, useD, useDispatch } from '@/store';
import { DataTable, type Col } from '@/components/DataTable';
import { PageHeader, Pill, Section, Input } from '@/components/ui';
import { fdate, lakh } from '@/lib/format';
import { HQ_OPTS } from '@/lib/biz';
import type { MR, HQ } from '@/data/types';

export default function Employees() {
  const db = useDB();
  const D = useD();
  const dispatch = useDispatch();
  const [edit, setEdit] = React.useState<Record<string, number>>({});
  const commit = (m: MR) => {
    const v = edit[m.id];
    if (v === undefined || v === m.target || v <= 0) return;
    dispatch('updateMR', { id: m.id, target: v });
    toast.success('Target updated', { description: `${m.name}: ${lakh(m.target)} → ${lakh(v)}` });
  };
  const cols: Col<MR>[] = [
    { key: 'n', header: 'MR', th: true, value: (m) => m.name, render: (m) => <div><div>{m.name}</div><div className="text-xs font-normal text-ink-muted">{m.phone} · {m.device}</div></div> },
    { key: 'h', header: 'HQ', value: (m) => m.hq },
    { key: 'mg', header: 'Manager', muted: true, value: (m) => m.manager },
    { key: 'j', header: 'Joined', muted: true, value: (m) => fdate(m.joined) },
    { key: 'd', header: 'Doctors', align: 'right', value: (m) => db.doctors.filter((d) => d.mrId === m.id && d.status === 'approved').length },
    { key: 't', header: 'Monthly target (₹)', align: 'right', value: (m) => m.target, render: (m) => <Input aria-label={`Target for ${m.name}`} type="number" step={5000} className="ml-auto w-32 text-right" value={edit[m.id] ?? m.target} onClick={(e) => e.stopPropagation()} onChange={(e) => setEdit({ ...edit, [m.id]: Number(e.target.value) })} onBlur={() => commit(m)} onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()} /> },
    { key: 's', header: 'Status', value: (m) => m.status, render: (m) => <Pill tone={m.status === 'active' ? 'green' : 'red'}>{m.status === 'active' ? 'Active' : 'Not started'}</Pill> },
  ];
  const hqs = HQ_OPTS.map((h) => h.value as HQ);
  return (
    <>
      <PageHeader crumb="Settings / Employees & HQs" title="Employees & HQs" sub={`${db.mrs.length} MRs across ${hqs.length} headquarters · edit a target and press Enter`} />
      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {hqs.map((h) => {
          const mrs = db.mrs.filter((m) => m.hq === h);
          return (
            <Section key={h} title={h}>
              <div className="mt-1 text-[13px] text-ink-muted">{mrs.length} MRs · {db.stockists.filter((s) => s.city === h).length} stockists</div>
              <div className="font-display mt-2 text-lg font-bold">{lakh(mrs.reduce((a, m) => a + m.target, 0))}</div>
              <div className="text-xs text-ink-muted">monthly target · {Math.round(mrs.reduce((a, m) => a + (D.mrMonth.get(m.id)?.primary ?? 0), 0) / Math.max(1, mrs.reduce((a, m) => a + m.target, 0)) * 100)}% done</div>
            </Section>
          );
        })}
      </div>
      <DataTable rows={db.mrs} cols={cols} rowKey={(m) => m.id} exportName="Employees" exportArea="Masters" search={(m) => `${m.name} ${m.hq}`} filters={[{ key: 'hq', label: 'All HQs', options: HQ_OPTS, test: (m, v) => m.hq === v }]} />
    </>
  );
}

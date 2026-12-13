import { useSearchParams } from 'react-router-dom';
import { useDB, useD } from '@/store';
import { DataTable, type Col } from '@/components/DataTable';
import { PageHeader, Select, Stat, Pill } from '@/components/ui';
import { fdate, rupee } from '@/lib/format';

interface Entry { id: string; date: string; kind: 'Bill' | 'Receipt' | 'Credit note' | 'Debit note'; ref: string; detail: string; dr: number; cr: number }

export default function PartyLedger() {
  const db = useDB();
  const D = useD();
  const [sp, setSp] = useSearchParams();
  const party = sp.get('party') ?? 's1';
  const entries: Entry[] = [
    ...db.invoices.filter((i) => i.partyId === party).map((i) => ({ id: i.id, date: i.date, kind: 'Bill' as const, ref: i.no, detail: `${i.items.length} items · due ${fdate(i.dueDate)}`, dr: i.total, cr: 0 })),
    ...db.receipts.filter((r) => r.partyId === party).map((r) => ({ id: r.id, date: r.date, kind: 'Receipt' as const, ref: r.no, detail: `${r.mode} · ${r.ref} · ${r.bank}`, dr: 0, cr: r.amount })),
    ...db.notes.filter((n) => n.partyId === party).map((n) => ({ id: n.id, date: n.date, kind: (n.kind === 'credit' ? 'Credit note' : 'Debit note') as Entry['kind'], ref: n.no, detail: n.reason, dr: n.kind === 'debit' ? n.amount : 0, cr: n.kind === 'credit' ? n.amount : 0 })),
  ].sort((a, b) => a.date.localeCompare(b.date));
  let bal = 0;
  const rows = entries.map((e) => ({ ...e, bal: (bal += e.dr - e.cr) })).reverse();
  const tone = { Bill: 'teal', Receipt: 'green', 'Credit note': 'blue', 'Debit note': 'red' } as const;
  const cols: Col<(typeof rows)[number]>[] = [
    { key: 'd', header: 'Date', muted: true, value: (e) => fdate(e.date) },
    { key: 'k', header: 'Type', value: (e) => e.kind, render: (e) => <Pill tone={tone[e.kind]}>{e.kind}</Pill> },
    { key: 'r', header: 'Reference', th: true, value: (e) => e.ref },
    { key: 'x', header: 'Details', muted: true, value: (e) => e.detail },
    { key: 'dr', header: 'Debit', align: 'right', value: (e) => e.dr, render: (e) => (e.dr ? rupee(e.dr) : '') },
    { key: 'cr', header: 'Credit', align: 'right', value: (e) => e.cr, render: (e) => (e.cr ? <span className="text-green">{rupee(e.cr)}</span> : '') },
    { key: 'b', header: 'Balance', align: 'right', value: (e) => e.bal, render: (e) => <b>{rupee(e.bal)}</b> },
  ];
  const parties = [...db.stockists.map((s) => ({ value: s.id, label: s.name })), ...db.doctors.filter((d) => db.invoices.some((i) => i.partyId === d.id)).map((d) => ({ value: d.id, label: `${d.name} (doctor)` }))];
  const age = D.ageing.get(party) ?? [0, 0, 0, 0];
  return (
    <>
      <PageHeader crumb="Accounts / Party ledger" title="Party ledger" sub="Bills, receipts and notes for one party, with a running balance" right={<div className="w-80"><Select ariaLabel="Party" value={party} onChange={(v) => { sp.set('party', v); setSp(sp, { replace: true }); }} options={parties} /></div>} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Balance due" value={rupee(D.outstanding.get(party) ?? 0)} sub={D.partyName(party)} />
        <Stat label="Billed to date" value={rupee(entries.reduce((a, e) => a + e.dr, 0))} />
        <Stat label="Received to date" value={rupee(entries.reduce((a, e) => a + e.cr, 0))} />
        <Stat label="Over 90 days" value={rupee(age[3])} sub={age[3] > 0.5 ? 'follow up' : 'clean'} />
      </div>
      <DataTable rows={rows} cols={cols} rowKey={(e) => e.id} exportName={`Ledger ${D.partyName(party)}`} exportArea="Accounts" pdf search={(e) => `${e.ref} ${e.detail}`} pageSize={40} />
    </>
  );
}

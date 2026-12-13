import { useNavigate } from 'react-router-dom';
import { useDB, useD } from '@/store';
import { DataTable, type Col } from '@/components/DataTable';
import { PageHeader, Drawer, DL, Stat, Button, Pill } from '@/components/ui';
import { fdate, fmonth, lakh, num, rupee } from '@/lib/format';
import { invoiceStatus, mrName, HQ_OPTS } from '@/lib/biz';
import { useOpenParam } from '@/lib/hooks';
import type { Stockist } from '@/data/types';

export default function StockistList() {
  const db = useDB();
  const D = useD();
  const nav = useNavigate();
  const [open, setOpen] = useOpenParam();
  const total = (id: string) => db.invoices.filter((i) => i.partyId === id).reduce((a, i) => a + i.total, 0);
  const cols: Col<Stockist>[] = [
    { key: 'n', header: 'Stockist', th: true, value: (s) => s.name },
    { key: 'c', header: 'HQ', muted: true, value: (s) => s.city },
    { key: 'g', header: 'GSTIN', muted: true, value: (s) => s.gstin },
    { key: 'mr', header: 'MR', value: (s) => mrName(D, s.mrId) },
    { key: 'on', header: 'On RxFlow since', muted: true, value: (s) => fdate(s.onboarded) },
    { key: 't', header: 'Purchases to date', align: 'right', value: (s) => total(s.id), render: (s) => lakh(total(s.id)) },
    { key: 'o', header: 'Outstanding', align: 'right', value: (s) => D.outstanding.get(s.id) ?? 0, render: (s) => <b>{rupee(D.outstanding.get(s.id) ?? 0)}</b> },
  ];
  const s = open ? D.stockist.get(open) : undefined;
  const inv = s ? db.invoices.filter((i) => i.partyId === s.id).slice(-6).reverse() : [];
  const stock = s ? Object.entries(db.stockistStock[s.id] ?? {}).filter(([, q]) => q > 0).sort((a, b) => b[1] - a[1]).slice(0, 6) : [];
  const st = s ? db.statements.filter((x) => x.stockistId === s.id).slice(-3).reverse() : [];
  const age = s ? D.ageing.get(s.id) ?? [0, 0, 0, 0] : [0, 0, 0, 0];
  return (
    <>
      <PageHeader crumb="Stockists / Stockist list" title="Stockists" sub={`${db.stockists.length} distributors across 5 HQs · all on 30-day credit`} />
      <DataTable rows={db.stockists} cols={cols} rowKey={(x) => x.id} onRowClick={(x) => setOpen(x.id)} exportName="Stockists" exportArea="Stockists" pdf search={(x) => `${x.name} ${x.city} ${x.gstin}`} filters={[{ key: 'hq', label: 'All HQs', options: HQ_OPTS, test: (x, v) => x.city === v }]} />
      <Drawer wide open={!!s} onOpenChange={(v) => !v && setOpen(null)} title={s?.name ?? ''} sub={s ? `${s.city}, Uttar Pradesh · GSTIN ${s.gstin}` : ''}
        footer={s && <><Button variant="secondary" onClick={() => nav(`/accounts/ledger?party=${s.id}`)}>Party ledger</Button><Button variant="secondary" onClick={() => nav(`/stockists/stock?s=${s.id}`)}>Stock</Button><Button onClick={() => nav(`/accounts/receipts?new=1&party=${s.id}`)}>Record receipt</Button></>}>
        {s && (
          <div className="flex flex-col gap-5">
            <div className="grid grid-cols-3 gap-3">
              <Stat label="Outstanding" value={lakh(D.outstanding.get(s.id) ?? 0)} sub={age[3] > 0 ? `${lakh(age[3])} over 90 days` : 'nothing over 90 days'} />
              <Stat label="Stock on hand" value={num(D.stockistUnits.get(s.id) ?? 0)} sub="units" />
              <Stat label="Purchases" value={lakh(total(s.id))} sub="since onboarding" />
            </div>
            <DL rows={[['Contact', `${s.contact} · ${s.phone}`], ['MR', mrName(D, s.mrId)], ['Credit terms', `${s.creditDays} days`], ['Ageing', `0–30 ${rupee(age[0])} · 31–60 ${rupee(age[1])} · 61–90 ${rupee(age[2])} · 90+ ${rupee(age[3])}`]]} />
            <div>
              <div className="mb-2 text-xs font-bold uppercase tracking-wide text-ink-muted">Recent bills</div>
              <div className="flex flex-col divide-y divide-line-soft text-sm">{inv.map((i) => { const x = invoiceStatus(i, D); return <button type="button" key={i.id} onClick={() => nav(`/sales/invoices?open=${i.id}`)} className="flex items-center justify-between py-2 text-left hover:text-teal"><span>{i.no} · {fdate(i.date)}</span><span className="flex items-center gap-2"><Pill tone={x.tone}>{x.label}</Pill><b>{rupee(i.total)}</b></span></button>; })}</div>
            </div>
            <div>
              <div className="mb-2 text-xs font-bold uppercase tracking-wide text-ink-muted">Top stock at this stockist</div>
              <div className="flex flex-col divide-y divide-line-soft text-sm">{stock.map(([pid, q]) => <div key={pid} className="flex justify-between py-2"><span>{D.product.get(pid)?.name}</span><b>{num(q)}</b></div>)}</div>
            </div>
            <div>
              <div className="mb-2 text-xs font-bold uppercase tracking-wide text-ink-muted">Month-end statements</div>
              <div className="flex flex-wrap gap-2">{st.map((x) => <Pill key={x.id} tone={x.status === 'settled' ? 'green' : 'amber'}>{fmonth(`${x.month}-01`)} · {x.status}</Pill>)}</div>
            </div>
          </div>
        )}
      </Drawer>
    </>
  );
}

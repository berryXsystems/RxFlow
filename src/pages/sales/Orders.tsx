import * as React from 'react';
import { useNavigate } from 'react-router-dom';
import { useDB, useD } from '@/store';
import { DataTable, type Col } from '@/components/DataTable';
import { PageHeader, Pill, Button, Segmented, Drawer, DL } from '@/components/ui';
import { fdatetime, ftime, rupee } from '@/lib/format';
import { mrName, pName } from '@/lib/biz';
import { useOpenParam } from '@/lib/hooks';
import type { Order } from '@/data/types';

export default function Orders() {
  const db = useDB();
  const D = useD();
  const nav = useNavigate();
  const [tab, setTab] = React.useState<'pending' | 'billed'>('pending');
  const [open, setOpen] = useOpenParam();
  const pending = db.orders.filter((o) => o.status === 'pending').slice().reverse();
  const rows = tab === 'pending' ? pending : db.orders.filter((o) => o.status === 'billed').slice().reverse();
  const cols: Col<Order>[] = [
    { key: 'no', header: 'Order', th: true, value: (o) => o.no },
    { key: 'date', header: 'Logged', muted: true, value: (o) => fdatetime(o.date), render: (o) => (o.date.startsWith('2026-12-13') ? `Today, ${ftime(o.date)}` : fdatetime(o.date)) },
    { key: 'mr', header: 'MR', value: (o) => mrName(D, o.mrId) },
    { key: 'party', header: 'For', value: (o) => D.partyName(o.partyId), render: (o) => <div><div className="font-medium">{D.partyName(o.partyId)}</div><div className="text-xs text-ink-muted">{o.partyType === 'doctor' ? 'Doctor · HQ direct' : `Stockist · ${D.partyCity(o.partyId)}`}</div></div> },
    { key: 'items', header: 'Items', value: (o) => o.items.map((i) => `${pName(D, i.productId)} ×${i.qty}`).join(', '), render: (o) => <span className="text-[13px] text-ink-muted">{o.items.map((i) => `${pName(D, i.productId).split(' ').slice(0, 2).join(' ')} ×${i.qty}`).join(', ')}</span> },
    { key: 'value', header: 'Value', align: 'right', value: (o) => o.value, render: (o) => <b>{rupee(o.value)}</b> },
    tab === 'pending'
      ? { key: 'act', header: '', noExport: true, render: (o) => <Button size="sm" onClick={(e) => { e.stopPropagation(); nav(`/sales/new?order=${o.id}`); }}>Bill this order</Button> }
      : { key: 'inv', header: 'Invoice', value: (o) => (o.invoiceId ? D.invoice.get(o.invoiceId)?.no ?? '' : ''), render: (o) => <Pill tone="green">{o.invoiceId ? D.invoice.get(o.invoiceId)?.no : 'Billed'}</Pill> },
  ];
  const o = open ? db.orders.find((x) => x.id === open) : undefined;
  return (
    <>
      <PageHeader crumb="Sales & Billing / Orders to bill" title="Orders to bill" sub={`${pending.length} MR orders waiting for the office · ${rupee(pending.reduce((a, x) => a + x.value, 0))}`}
        right={<Segmented value={tab} onChange={setTab} options={[{ value: 'pending', label: `Waiting (${pending.length})` }, { value: 'billed', label: 'Billed' }]} />} />
      <DataTable rows={rows} cols={cols} rowKey={(x) => x.id} onRowClick={(x) => setOpen(x.id)} exportName={tab === 'pending' ? 'Orders to bill' : 'Billed orders'} exportArea="Billing"
        search={(x) => `${x.no} ${mrName(D, x.mrId)} ${D.partyName(x.partyId)}`} searchPlaceholder="Search order, MR or party…" emptyTitle="All orders are billed" emptySub="New orders logged in the CBO app appear here instantly." />
      <Drawer open={!!o} onOpenChange={(v) => !v && setOpen(null)} title={o?.no ?? ''} sub={o ? `${mrName(D, o.mrId)} · ${fdatetime(o.date)}` : ''}
        footer={o?.status === 'pending' ? <Button onClick={() => nav(`/sales/new?order=${o.id}`)}>Bill this order</Button> : o?.invoiceId ? <Button variant="secondary" onClick={() => nav(`/sales/invoices?open=${o.invoiceId}`)}>Open invoice</Button> : undefined}>
        {o && (
          <div className="flex flex-col gap-5">
            <DL rows={[['For', D.partyName(o.partyId)], ['Type', o.partyType === 'doctor' ? 'Doctor sale, direct from HQ' : 'Stockist order'], ['Logged via', o.source === 'cbo' ? 'CBO app' : 'Phone call'], ['Status', o.status === 'pending' ? 'Waiting to be billed' : `Billed · ${D.invoice.get(o.invoiceId ?? '')?.no ?? ''}`]]} />
            <div className="flex flex-col divide-y divide-line-soft text-sm">
              {o.items.map((it, i) => <div key={i} className="flex justify-between py-2.5"><span>{pName(D, it.productId)}<span className="block text-xs text-ink-muted">{o.partyType === 'doctor' ? 'PTR' : 'PTS'} ₹{it.rate}{it.disc ? ` · disc ${it.disc}%` : ''} · HQ stock {D.hqStock.get(it.productId) ?? 0}</span></span><b>× {it.qty}</b></div>)}
            </div>
            <div className="font-display flex justify-between text-lg font-bold"><span>Value incl. GST</span><span>{rupee(o.value)}</span></div>
          </div>
        )}
      </Drawer>
    </>
  );
}

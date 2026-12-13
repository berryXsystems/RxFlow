import * as React from 'react';
import { useSearchParams } from 'react-router-dom';
import { addMonths, format } from 'date-fns';
import { Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useDB, useD, useDispatch } from '@/store';
import { useRange, inRange } from '@/lib/range';
import { DataTable, type Col } from '@/components/DataTable';
import { DateRangeControl } from '@/components/DateRange';
import { PageHeader, Button, Modal, Field, Select, Input, Drawer, DL } from '@/components/ui';
import { fdate, fexp, num, rupee } from '@/lib/format';
import { pName } from '@/lib/biz';
import { useOpenParam } from '@/lib/hooks';
import type { GRN as G } from '@/data/types';

type Line = { productId: string; qty: number };

export default function GRN() {
  const db = useDB();
  const D = useD();
  const r = useRange();
  const dispatch = useDispatch();
  const [sp, setSp] = useSearchParams();
  const [openId, setOpenId] = useOpenParam();
  const [open, setOpen] = React.useState(sp.get('new') === '1');
  const low = db.products.filter((p) => (D.hqStock.get(p.id) ?? 0) < p.reorderLevel * 1.5).slice(0, 3);
  const pre = sp.get('lines')?.split(',').map((x) => { const [productId, q] = x.split(':'); return { productId: productId!, qty: Number(q) }; }).filter((l) => D.product.has(l.productId) && l.qty > 0);
  const [lines, setLines] = React.useState<Line[]>(pre?.length ? pre : low.length ? low.map((p) => ({ productId: p.id, qty: Math.ceil((p.reorderLevel * 2) / 50) * 50 })) : [{ productId: 'p1', qty: 500 }]);
  const [supInv, setSupInv] = React.useState(`ZF/26/${4200 + db.grns.length * 7}`);
  const rows = db.grns.filter((g) => inRange(g.date, r.from, r.to)).slice().reverse();
  const cols: Col<G>[] = [
    { key: 'no', header: 'GRN', th: true, value: (g) => g.no },
    { key: 'date', header: 'Received', muted: true, value: (g) => fdate(g.date) },
    { key: 'sup', header: 'Supplier invoice', muted: true, value: (g) => g.supplierInvoice },
    { key: 'lines', header: 'Batches', align: 'right', value: (g) => g.items.length },
    { key: 'units', header: 'Units', align: 'right', value: (g) => g.items.reduce((a, x) => a + x.qty, 0), render: (g) => num(g.items.reduce((a, x) => a + x.qty, 0)) },
    { key: 'val', header: 'Value incl. GST', align: 'right', value: (g) => g.value, render: (g) => <b>{rupee(g.value)}</b> },
  ];
  const close = () => { setOpen(false); sp.delete('new'); sp.delete('lines'); setSp(sp, { replace: true }); };
  const save = () => {
    const items = lines.filter((l) => l.qty > 0).map((l, i) => {
      const p = D.product.get(l.productId)!;
      const mfg = '2026-11-20';
      const shelf = p.form === 'Syrup' || p.form === 'Drops' ? 18 : 24;
      return { productId: p.id, batchNo: `${p.short}2611${String.fromCharCode(88 + (i % 3))}`, mfg, expiry: format(addMonths(new Date(2026, 10, 1), shelf), 'yyyy-MM-dd'), qty: l.qty, rate: Math.round(p.pts * 0.62 * 100) / 100 };
    });
    dispatch('grn', { supplierInvoice: supInv, items });
    toast.success('Stock received', { description: `${items.length} new batches · HQ stock increased` });
    close();
  };
  const g = openId ? db.grns.find((x) => x.id === openId) : undefined;
  const est = lines.reduce((a, l) => { const p = D.product.get(l.productId); return a + (p ? l.qty * p.pts * 0.62 * (1 + p.gst / 100) : 0); }, 0);
  return (
    <>
      <PageHeader crumb="Inventory / Purchases / GRN" title="Purchases / GRN" sub={`Stock received from ${db.manufacturer.name.replace(' (fictional)', '')}`} right={<DateRangeControl />} />
      <DataTable rows={rows} cols={cols} rowKey={(x) => x.id} onRowClick={(x) => setOpenId(x.id)} exportName="Goods received notes" exportArea="Inventory" right={<Button onClick={() => setOpen(true)}>+ Receive stock</Button>} search={(x) => `${x.no} ${x.supplierInvoice}`} emptyTitle="No deliveries in this period" />
      <Drawer open={!!g} onOpenChange={(v) => !v && setOpenId(null)} title={g?.no ?? ''} sub={g ? `${fdate(g.date)} · ${g.supplierInvoice}` : ''}>
        {g && (
          <div className="flex flex-col gap-4">
            <DL rows={[['Supplier', db.manufacturer.name], ['Value incl. GST', rupee(g.value)], ['Paid', db.supplierPayments.some((p) => p.grnIds.includes(g.id)) ? 'Yes' : 'Not yet']]} />
            <div className="flex flex-col divide-y divide-line-soft text-sm">
              {g.items.map((it) => { const b = D.batch.get(it.batchId); return <div key={it.batchId} className="flex justify-between py-2"><span>{pName(D, it.productId)}<span className="block text-xs text-ink-muted">{b?.batchNo} · exp {b && fexp(b.expiry)} · ₹{it.rate}/unit</span></span><b>{num(it.qty)}</b></div>; })}
            </div>
          </div>
        )}
      </Drawer>
      <Modal open={open} onOpenChange={(v) => (v ? setOpen(true) : close())} title="Receive stock (GRN)" sub="New batches are added to HQ stock as soon as you save."
        footer={<><Button variant="secondary" onClick={close}>Cancel</Button><Button disabled={!lines.some((l) => l.qty > 0)} onClick={save}>Save GRN · {rupee(est)}</Button></>}>
        <div className="flex flex-col gap-3">
          <Field label="Supplier invoice no"><Input value={supInv} onChange={(e) => setSupInv(e.target.value)} /></Field>
          {lines.map((l, i) => (
            <div key={i} className="grid grid-cols-[1fr_96px_auto] items-end gap-2">
              <Field label={i === 0 ? 'Product' : ''}><Select value={l.productId} onChange={(v) => setLines(lines.map((x, j) => (j === i ? { ...x, productId: v } : x)))} options={db.products.map((p) => ({ value: p.id, label: `${p.name} · ${D.hqStock.get(p.id) ?? 0} at HQ` }))} /></Field>
              <Field label={i === 0 ? 'Units' : ''}><Input type="number" min={0} step={50} value={l.qty} onChange={(e) => setLines(lines.map((x, j) => (j === i ? { ...x, qty: Number(e.target.value) } : x)))} /></Field>
              <button type="button" aria-label="Remove line" onClick={() => setLines(lines.filter((_, j) => j !== i))} className="rounded-[10px] border border-line p-2.5 text-ink-muted hover:text-red"><Trash2 size={16} /></button>
            </div>
          ))}
          <button type="button" onClick={() => setLines([...lines, { productId: 'p2', qty: 300 }])} className="flex items-center justify-center gap-2 rounded-xl border-[1.5px] border-dashed border-[#A7CFC9] p-2.5 text-sm font-semibold text-teal"><Plus size={15} /> Add line</button>
          <div className="text-xs text-ink-muted">Batch numbers and expiry dates are filled from the manufacturer's dispatch note (Nov 2026 batches).</div>
        </div>
      </Modal>
    </>
  );
}

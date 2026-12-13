import * as React from 'react';
import { toast } from 'sonner';
import { useDB, useD, useDispatch } from '@/store';
import { DataTable, type Col } from '@/components/DataTable';
import { PageHeader, Pill, Drawer, Field, Input, Select, Button, DL } from '@/components/ui';
import { num } from '@/lib/format';
import { useOpenParam } from '@/lib/hooks';
import type { Product } from '@/data/types';

export default function ProductsPricing() {
  const db = useDB();
  const D = useD();
  const dispatch = useDispatch();
  const [open, setOpen] = useOpenParam();
  const p = open ? D.product.get(open) : undefined;
  const [f, setF] = React.useState({ pts: 0, ptr: 0, mrp: 0, gst: 12, reorderLevel: 0, active: true });
  React.useEffect(() => { if (p) setF({ pts: p.pts, ptr: p.ptr, mrp: p.mrp, gst: p.gst, reorderLevel: p.reorderLevel, active: p.active }); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const cols: Col<Product>[] = [
    { key: 'n', header: 'Product', th: true, value: (x) => x.name, render: (x) => <div><div>{x.name}</div><div className="text-xs font-normal text-ink-muted">{x.pack} · {x.category}</div></div> },
    { key: 'h', header: 'HSN', muted: true, value: (x) => x.hsn },
    { key: 'g', header: 'GST', align: 'right', value: (x) => `${x.gst}%` },
    { key: 'pts', header: 'PTS', align: 'right', value: (x) => x.pts, render: (x) => `₹${x.pts}` },
    { key: 'ptr', header: 'PTR', align: 'right', value: (x) => x.ptr, render: (x) => <b>₹{x.ptr}</b> },
    { key: 'mrp', header: 'MRP', align: 'right', value: (x) => x.mrp, render: (x) => `₹${x.mrp}` },
    { key: 'm', header: 'Stockist margin', align: 'right', muted: true, value: (x) => `${Math.round(((x.ptr - x.pts) / x.ptr) * 100)}%` },
    { key: 's', header: 'Status', value: (x) => (x.active ? 'Active' : 'Inactive'), render: (x) => <Pill tone={x.active ? 'green' : 'slate'}>{x.active ? 'Active' : 'Inactive'}</Pill> },
  ];
  const invalid = !(f.pts > 0 && f.ptr > f.pts && f.mrp > f.ptr);
  const save = () => {
    if (!p) return;
    const patch = Object.fromEntries(Object.entries(f).filter(([k, v]) => (p as unknown as Record<string, unknown>)[k] !== v));
    if (!Object.keys(patch).length) return setOpen(null);
    dispatch('updateProduct', { id: p.id, patch });
    toast.success('Product updated', { description: `${p.name} · new bills use the new price. Recorded in the audit log.` });
    setOpen(null);
  };
  const n = (k: 'pts' | 'ptr' | 'mrp' | 'reorderLevel') => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: Number(e.target.value) });
  return (
    <>
      <PageHeader crumb="Settings / Products & pricing" title="Products & pricing" sub={`${db.products.length} products · PTS (to stockist) · PTR (to retailer/doctor) · MRP · GST · HSN`} />
      <DataTable rows={db.products} cols={cols} rowKey={(x) => x.id} onRowClick={(x) => setOpen(x.id)} exportName="Products and pricing" exportArea="Masters" pdf search={(x) => `${x.name} ${x.hsn} ${x.category}`} pageSize={40}
        filters={[{ key: 'c', label: 'All categories', options: [...new Set(db.products.map((x) => x.category))].map((c) => ({ value: c, label: c })), test: (x, v) => x.category === v }, { key: 'g', label: 'All GST slabs', options: ['5', '12', '18'].map((g) => ({ value: g, label: `${g}%` })), test: (x, v) => String(x.gst) === v }]} />
      <Drawer open={!!p} onOpenChange={(v) => !v && setOpen(null)} title={p?.name ?? ''} sub={p ? `${p.pack} · HSN ${p.hsn} · ${num(D.hqStock.get(p.id) ?? 0)} units at HQ` : ''}
        footer={<><Button variant="secondary" onClick={() => setOpen(null)}>Cancel</Button><Button disabled={invalid} onClick={save}>Save changes</Button></>}>
        {p && (
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-3 gap-3">
              <Field label="PTS (₹)"><Input type="number" step="0.5" value={f.pts} onChange={n('pts')} /></Field>
              <Field label="PTR (₹)"><Input type="number" step="0.5" value={f.ptr} onChange={n('ptr')} /></Field>
              <Field label="MRP (₹)"><Input type="number" step="0.5" value={f.mrp} onChange={n('mrp')} /></Field>
            </div>
            {invalid && <div className="text-sm text-red">Prices must go up: PTS &lt; PTR &lt; MRP.</div>}
            <div className="grid grid-cols-2 gap-3">
              <Field label="GST"><Select value={String(f.gst)} onChange={(v) => setF({ ...f, gst: Number(v) as 5 | 12 | 18 })} options={['5', '12', '18'].map((g) => ({ value: g, label: `${g}%` }))} /></Field>
              <Field label="Reorder level (units)"><Input type="number" value={f.reorderLevel} onChange={n('reorderLevel')} /></Field>
            </div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-teal" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} /> Active (can be billed and logged in CBO)</label>
            <DL rows={[['Stockist margin', `${Math.round(((f.ptr - f.pts) / f.ptr) * 100)}%`], ['Retailer margin', `${Math.round(((f.mrp - f.ptr) / f.mrp) * 100)}%`]]} />
            <div className="rounded-xl bg-amber-soft p-3 text-[13px] text-amber">Price changes apply to new bills only. Old bills keep the price they were raised at.</div>
          </div>
        )}
      </Drawer>
    </>
  );
}

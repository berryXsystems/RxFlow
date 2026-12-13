import { useDB, useD } from '@/store';
import { DataTable, type Col } from '@/components/DataTable';
import { PageHeader, Pill, Drawer, DL, Stat } from '@/components/ui';
import { fdate, fexp, lakh, num, rupee } from '@/lib/format';
import { productSales } from '@/lib/biz';
import { daysToExpiry } from '@/store/derive';
import { useOpenParam } from '@/lib/hooks';
import type { Product } from '@/data/types';

export default function Products() {
  const db = useDB();
  const D = useD();
  const [open, setOpen] = useOpenParam();
  const sold = productSales(db, D, '2026-11-14', '2026-12-13');
  const atStockists = new Map<string, number>();
  Object.values(db.stockistStock).forEach((m) => Object.entries(m).forEach(([pid, q]) => atStockists.set(pid, (atStockists.get(pid) ?? 0) + q)));
  const cover = (p: Product) => { const s = sold.get(p.id)?.units ?? 0; return s ? Math.round((D.hqStock.get(p.id) ?? 0) / (s / 30)) : 999; };
  const status = (p: Product) => { const q = D.hqStock.get(p.id) ?? 0; return q < p.reorderLevel ? { l: 'Reorder', t: 'red' as const } : cover(p) < 21 ? { l: 'Watch', t: 'amber' as const } : { l: 'Healthy', t: 'green' as const }; };
  const cols: Col<Product>[] = [
    { key: 'name', header: 'Product', th: true, value: (p) => p.name, render: (p) => <div><div>{p.name}</div><div className="text-xs font-normal text-ink-muted">{p.category} · {p.pack}</div></div> },
    { key: 'hq', header: 'HQ units', align: 'right', value: (p) => D.hqStock.get(p.id) ?? 0, render: (p) => <b>{num(D.hqStock.get(p.id) ?? 0)}</b> },
    { key: 'val', header: 'Value (PTS)', align: 'right', value: (p) => (D.hqStock.get(p.id) ?? 0) * p.pts, render: (p) => rupee((D.hqStock.get(p.id) ?? 0) * p.pts) },
    { key: 'sold', header: 'Billed, 30 days', align: 'right', value: (p) => sold.get(p.id)?.units ?? 0, render: (p) => num(sold.get(p.id)?.units ?? 0) },
    { key: 'cover', header: 'Days of cover', align: 'right', value: (p) => cover(p), render: (p) => (cover(p) >= 999 ? '—' : `${cover(p)} days`) },
    { key: 'st', header: 'At stockists', align: 'right', muted: true, value: (p) => atStockists.get(p.id) ?? 0, render: (p) => num(atStockists.get(p.id) ?? 0) },
    { key: 'status', header: 'Status', value: (p) => status(p).l, render: (p) => <Pill tone={status(p).t}>{status(p).l}</Pill> },
  ];
  const p = open ? D.product.get(open) : undefined;
  const bs = p ? db.batches.filter((b) => b.productId === p.id && b.hqQty > 0).sort((a, b) => a.expiry.localeCompare(b.expiry)) : [];
  return (
    <>
      <PageHeader crumb="Inventory / Stock by product" title="Stock by product" sub={`${db.products.length} products · ${lakh(D.hqValue)} at HQ`} />
      <DataTable rows={db.products} cols={cols} rowKey={(x) => x.id} onRowClick={(x) => setOpen(x.id)} exportName="Stock by product" exportArea="Inventory" pdf search={(x) => `${x.name} ${x.category}`} searchPlaceholder="Search products…"
        filters={[
          { key: 'cat', label: 'All categories', options: [...new Set(db.products.map((x) => x.category))].map((c) => ({ value: c, label: c })), test: (x, v) => x.category === v },
          { key: 'st', label: 'All statuses', options: ['Reorder', 'Watch', 'Healthy'].map((v) => ({ value: v, label: v })), test: (x, v) => status(x).l === v },
        ]} pageSize={40} />
      <Drawer open={!!p} onOpenChange={(v) => !v && setOpen(null)} title={p?.name ?? ''} sub={p ? `${p.category} · ${p.pack} · HSN ${p.hsn}` : ''}>
        {p && (
          <div className="flex flex-col gap-5">
            <div className="grid grid-cols-2 gap-3"><Stat label="At HQ" value={num(D.hqStock.get(p.id) ?? 0)} sub={rupee((D.hqStock.get(p.id) ?? 0) * p.pts)} /><Stat label="At stockists" value={num(atStockists.get(p.id) ?? 0)} sub="units" /></div>
            <DL rows={[['PTS / PTR / MRP', `₹${p.pts} / ₹${p.ptr} / ₹${p.mrp}`], ['GST', `${p.gst}%`], ['Reorder level', `${p.reorderLevel} units`], ['Days of cover', cover(p) >= 999 ? '—' : `${cover(p)} days`]]} />
            <div>
              <div className="mb-2 text-xs font-bold uppercase tracking-wide text-ink-muted">Batches at HQ</div>
              <div className="flex flex-col divide-y divide-line-soft text-sm">
                {bs.map((b) => <div key={b.id} className="flex justify-between py-2"><span>{b.batchNo}<span className="block text-xs text-ink-muted">received {fdate(b.received)} · exp {fexp(b.expiry)}</span></span><span className="text-right"><b>{num(b.hqQty)}</b><span className="block text-xs text-ink-muted">{daysToExpiry(b.expiry)} days left</span></span></div>)}
              </div>
            </div>
          </div>
        )}
      </Drawer>
    </>
  );
}

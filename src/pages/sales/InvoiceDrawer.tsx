import { useNavigate } from 'react-router-dom';
import { Printer, Truck, Undo2 } from 'lucide-react';
import { useDB, useD } from '@/store';
import { Drawer, Button, Pill, DL } from '@/components/ui';
import { fdate, fdatetime, fexp, rupee, rupee2 } from '@/lib/format';
import { invoiceStatus, lineTaxable, mrName } from '@/lib/biz';

export function InvoiceDrawer({ id, onClose }: { id: string | null; onClose: () => void }) {
  const db = useDB();
  const D = useD();
  const nav = useNavigate();
  const iv = id ? D.invoice.get(id) : undefined;
  if (!iv) return <Drawer open={false} onOpenChange={onClose} title="" >{null}</Drawer>;
  const st = invoiceStatus(iv, D);
  const paid = db.receipts.flatMap((r) => r.allocations.filter((a) => a.invoiceId === iv.id).map((a) => ({ r, a })));
  const notes = db.notes.filter((n) => n.linked === iv.id);
  const ewb = db.eways.find((e) => e.invoiceId === iv.id);
  const orders = iv.orderIds.map((o) => db.orders.find((x) => x.id === o)?.no).filter(Boolean);
  return (
    <Drawer open={!!iv} onOpenChange={(o) => !o && onClose()} wide title={iv.no} sub={`${D.partyName(iv.partyId)} · ${fdatetime(iv.date)}`}
      footer={<>
        {iv.partyType === 'stockist' && <Button variant="secondary" icon={<Undo2 size={15} />} onClick={() => nav(`/sales/returns?new=${iv.id}`)}>Sales return</Button>}
        {!ewb && <Button variant="secondary" icon={<Truck size={15} />} onClick={() => nav(`/sales/eway?new=${iv.id}`)}>E-way bill</Button>}
        <Button icon={<Printer size={15} />} onClick={() => nav(`/invoice/${iv.id}`)}>Print invoice</Button>
      </>}>
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap gap-2"><Pill tone={st.tone}>{st.label}</Pill><Pill tone="slate">On credit · due {fdate(iv.dueDate)}</Pill>{ewb && <Pill tone="blue">EWB {ewb.ewbNo}</Pill>}</div>
        <DL rows={[
          ['Party', `${D.partyName(iv.partyId)} (${iv.partyType === 'stockist' ? 'stockist' : 'doctor, HQ direct'})`],
          ['City', D.partyCity(iv.partyId)],
          ['MR credited', mrName(D, iv.mrId)],
          ['From MR order', orders.length ? orders.join(', ') : '—'],
          ['Place of supply', `${iv.placeOfSupply} · ${iv.igst ? 'IGST' : 'CGST + SGST'}`],
          ['Created by', iv.createdBy],
        ]} />
        <table className="t w-full text-sm">
          <thead><tr className="text-left text-xs text-ink-muted"><th className="border-b border-line py-2 font-semibold">Item · batch</th><th className="border-b border-line py-2 text-right font-semibold">Qty</th><th className="border-b border-line py-2 text-right font-semibold">Rate</th><th className="border-b border-line py-2 text-right font-semibold">Taxable</th></tr></thead>
          <tbody>
            {iv.items.map((it, i) => {
              const p = D.product.get(it.productId)!;
              const b = D.batch.get(it.batchId);
              return (
                <tr key={i}>
                  <td className="border-b border-line-soft py-2.5"><div className="font-semibold">{p.name}</div><div className="text-xs text-ink-muted">{b?.batchNo} · exp {b ? fexp(b.expiry) : '—'} · GST {p.gst}%{it.disc ? ` · disc ${it.disc}%` : ''}</div></td>
                  <td className="border-b border-line-soft py-2.5 text-right">{it.qty}</td>
                  <td className="border-b border-line-soft py-2.5 text-right">₹{it.rate}</td>
                  <td className="border-b border-line-soft py-2.5 text-right">{rupee2(lineTaxable(it))}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className="flex flex-col gap-1.5 text-sm">
          <div className="flex justify-between"><span className="text-ink-muted">Taxable value</span><span>{rupee2(iv.taxable)}</span></div>
          {iv.igst ? <div className="flex justify-between"><span className="text-ink-muted">IGST</span><span>{rupee2(iv.igst)}</span></div>
            : <div className="flex justify-between"><span className="text-ink-muted">CGST + SGST</span><span>{rupee2(iv.cgst + iv.sgst)}</span></div>}
          <div className="font-display flex justify-between border-t border-line pt-2.5 text-xl font-bold"><span>Total</span><span>{rupee(iv.total)}</span></div>
          <div className="flex justify-between"><span className="text-ink-muted">Balance due</span><b>{rupee(Math.max(0, D.invoiceOpen.get(iv.id) ?? 0))}</b></div>
        </div>
        {(paid.length > 0 || notes.length > 0) && (
          <div>
            <div className="mb-2 text-xs font-bold uppercase tracking-wide text-ink-muted">History</div>
            <div className="flex flex-col gap-2 text-sm">
              {paid.map(({ r, a }) => <div key={r.id} className="flex justify-between rounded-xl bg-page px-3 py-2"><span>{r.no} · {r.mode} · {fdate(r.date)}</span><b className="text-green">−{rupee(a.amount)}</b></div>)}
              {notes.map((n) => <div key={n.id} className="flex justify-between rounded-xl bg-page px-3 py-2"><span>{n.no} · {n.reason}</span><b className={n.kind === 'credit' ? 'text-green' : 'text-red'}>{n.kind === 'credit' ? '−' : '+'}{rupee(n.amount)}</b></div>)}
            </div>
          </div>
        )}
      </div>
    </Drawer>
  );
}

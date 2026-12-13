import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Printer } from 'lucide-react';
import { useDB, useD } from '@/store';
import { Button } from '@/components/ui';
import { Logo } from '@/components/brand';
import { fdate, fexp, rupee, rupee2 } from '@/lib/format';
import { lineTaxable, mrName } from '@/lib/biz';

const words = (n: number): string => {
  const a = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  const two = (x: number) => (x < 20 ? a[x]! : `${b[Math.floor(x / 10)]}${x % 10 ? ' ' + a[x % 10] : ''}`);
  const three = (x: number) => (x >= 100 ? `${a[Math.floor(x / 100)]} Hundred${x % 100 ? ' ' + two(x % 100) : ''}` : two(x));
  if (n === 0) return 'Zero';
  const cr = Math.floor(n / 1e7), l = Math.floor((n % 1e7) / 1e5), t = Math.floor((n % 1e5) / 1000), h = n % 1000;
  return [cr && `${two(cr)} Crore`, l && `${two(l)} Lakh`, t && `${two(t)} Thousand`, h && three(h)].filter(Boolean).join(' ');
};

export default function PrintInvoice() {
  const { id } = useParams();
  const db = useDB();
  const D = useD();
  const nav = useNavigate();
  const iv = id ? D.invoice.get(id) : undefined;
  if (!iv) return <div className="p-10">Invoice not found.</div>;
  const c = db.company;
  const s = D.stockist.get(iv.partyId);
  const slabs = new Map<number, number>();
  iv.items.forEach((it) => { const g = D.product.get(it.productId)!.gst; slabs.set(g, (slabs.get(g) ?? 0) + lineTaxable(it)); });
  return (
    <div className="min-h-screen bg-page px-4 py-8">
      <div className="no-print mx-auto mb-4 flex max-w-[860px] justify-between">
        <Button variant="secondary" icon={<ArrowLeft size={15} />} onClick={() => nav(-1)}>Back</Button>
        <Button icon={<Printer size={15} />} onClick={() => window.print()}>Print / Save as PDF</Button>
      </div>
      <div className="print-area mx-auto max-w-[860px] rounded-[18px] bg-white p-8 text-[13px] shadow-card sm:p-10">
        <div className="flex flex-wrap justify-between gap-6 border-b border-line pb-6">
          <div className="flex gap-3">
            <Logo size={44} />
            <div>
              <div className="font-display text-lg font-bold">{c.name}</div>
              <div className="text-ink-muted">{c.address}, {c.city}, {c.state}</div>
              <div className="text-ink-muted">GSTIN {c.gstin} · DL {c.dl}</div>
            </div>
          </div>
          <div className="text-right">
            <div className="font-display text-2xl font-bold text-teal">TAX INVOICE</div>
            <div className="mt-1 font-semibold">{iv.no}</div>
            <div className="text-ink-muted">Date {fdate(iv.date)} · Due {fdate(iv.dueDate)}</div>
            <div className="text-ink-muted">Credit sale</div>
          </div>
        </div>
        <div className="grid gap-6 border-b border-line py-5 sm:grid-cols-2">
          <div><div className="text-xs font-bold uppercase text-ink-muted">Billed to</div><div className="mt-1 text-[15px] font-semibold">{D.partyName(iv.partyId)}</div><div className="text-ink-muted">{D.partyCity(iv.partyId)}, Uttar Pradesh</div>{s && <div className="text-ink-muted">GSTIN {s.gstin}</div>}</div>
          <div className="sm:text-right"><div className="text-xs font-bold uppercase text-ink-muted">Place of supply</div><div className="mt-1 font-semibold">{iv.placeOfSupply}</div><div className="text-ink-muted">MR: {mrName(D, iv.mrId)}</div></div>
        </div>
        <table className="mt-4 w-full border-collapse">
          <thead><tr className="bg-thead text-left text-[11px] uppercase tracking-wide text-ink-muted">
            {['#', 'Product', 'HSN', 'Batch', 'Exp', 'Qty', 'MRP', 'Rate', 'Disc', 'GST', 'Taxable'].map((h) => <th key={h} className={`px-2 py-2 font-semibold ${['Qty', 'MRP', 'Rate', 'Disc', 'GST', 'Taxable'].includes(h) ? 'text-right' : ''}`}>{h}</th>)}
          </tr></thead>
          <tbody>
            {iv.items.map((it, i) => { const p = D.product.get(it.productId)!; const b = D.batch.get(it.batchId); return (
              <tr key={i} className="border-b border-line-soft">
                <td className="px-2 py-2">{i + 1}</td><td className="px-2 py-2 font-medium">{p.name}</td><td className="px-2 py-2">{p.hsn}</td><td className="px-2 py-2">{b?.batchNo}</td><td className="px-2 py-2">{b && fexp(b.expiry)}</td>
                <td className="px-2 py-2 text-right">{it.qty}</td><td className="px-2 py-2 text-right">{p.mrp}</td><td className="px-2 py-2 text-right">{it.rate.toFixed(2)}</td><td className="px-2 py-2 text-right">{it.disc}%</td><td className="px-2 py-2 text-right">{p.gst}%</td><td className="px-2 py-2 text-right">{lineTaxable(it).toFixed(2)}</td>
              </tr>); })}
          </tbody>
        </table>
        <div className="mt-6 flex flex-wrap justify-between gap-6">
          <div className="max-w-[380px] text-ink-muted">
            <table className="text-xs"><tbody>{[...slabs.entries()].map(([g, t]) => <tr key={g}><td className="pr-4">GST {g}% on {rupee2(t)}</td><td>{iv.igst ? `IGST ${rupee2((t * g) / 100)}` : `CGST ${rupee2((t * g) / 200)} + SGST ${rupee2((t * g) / 200)}`}</td></tr>)}</tbody></table>
            <div className="mt-3"><b className="text-ink">Rupees {words(iv.total)} only</b></div>
            <div className="mt-3">{c.bank}</div>
            <div className="mt-1">{c.terms}</div>
          </div>
          <div className="min-w-[240px] text-sm">
            <div className="flex justify-between py-1"><span className="text-ink-muted">Taxable value</span><span>{rupee2(iv.taxable)}</span></div>
            {iv.igst ? <div className="flex justify-between py-1"><span className="text-ink-muted">IGST</span><span>{rupee2(iv.igst)}</span></div> : <>
              <div className="flex justify-between py-1"><span className="text-ink-muted">CGST</span><span>{rupee2(iv.cgst)}</span></div>
              <div className="flex justify-between py-1"><span className="text-ink-muted">SGST</span><span>{rupee2(iv.sgst)}</span></div></>}
            <div className="flex justify-between py-1"><span className="text-ink-muted">Round off</span><span>{rupee2(iv.total - iv.taxable - iv.cgst - iv.sgst - iv.igst)}</span></div>
            <div className="font-display mt-1 flex justify-between border-t border-line pt-2 text-lg font-bold"><span>Total</span><span>{rupee(iv.total)}</span></div>
            <div className="mt-10 text-right text-xs text-ink-muted">For {c.name}<br /><br />Authorised signatory</div>
          </div>
        </div>
        <div className="mt-8 border-t border-line pt-3 text-center text-[11px] text-ink-muted">Demo invoice for a fictional company · generated by RxFlow · Powered by BerryX Systems</div>
      </div>
    </div>
  );
}

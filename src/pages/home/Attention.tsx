import { useNavigate } from 'react-router-dom';
import { Clock, CreditCard, Receipt, Stethoscope, FileCheck2, PackageX } from 'lucide-react';
import { useDB, useD } from '@/store';
import { PageHeader, LinkCard } from '@/components/ui';
import { lakh, rupee } from '@/lib/format';
import { useAttention } from './Overview';

export default function Attention() {
  const db = useDB();
  const D = useD();
  const nav = useNavigate();
  const att = useAttention();
  const pendingSt = db.statements.filter((s) => s.status === 'pending');
  const low = db.products.filter((p) => (D.hqStock.get(p.id) ?? 0) < p.reorderLevel);
  const items = [
    { show: att.expiring.length > 0, icon: <Clock size={22} />, bg: '#FDF6EC', fg: '#B45309', title: `${att.expiring.length} batches expiring`, sub: `${lakh(att.expValue)} stock within 60 days — push or return`, to: '/insights/expiry' },
    { show: att.overdue.length > 0, icon: <CreditCard size={22} />, bg: '#FDECEC', fg: '#B91C1C', title: `${att.overdue.length} parties overdue`, sub: `${lakh(att.overdueValue)} pending 90+ days`, to: '/insights/collections' },
    { show: att.pending.length > 0, icon: <Receipt size={22} />, bg: '#EAF4FB', fg: '#0369A1', title: `${att.pending.length} MR orders to bill`, sub: `${rupee(att.pending.reduce((a, o) => a + o.value, 0))} waiting for the office`, to: '/sales/orders' },
    { show: D.pendingDoctors > 0, icon: <Stethoscope size={22} />, bg: '#EAF4FB', fg: '#0369A1', title: `${D.pendingDoctors} doctors waiting for approval`, sub: 'Added by MRs in the CBO app', to: '/doctors/approvals' },
    { show: pendingSt.length > 0, icon: <FileCheck2 size={22} />, bg: '#E6F4F1', fg: '#0F766E', title: `${pendingSt.length} month-end statements to settle`, sub: 'November 2026', to: '/stockists/statements' },
    { show: low.length > 0, icon: <PackageX size={22} />, bg: '#FDECEC', fg: '#B91C1C', title: `${low.length} products below reorder level`, sub: low.slice(0, 3).map((p) => p.name).join(', ') + (low.length > 3 ? '…' : ''), to: '/insights/reorder' },
  ].filter((x) => x.show);
  return (
    <>
      <PageHeader crumb="Command Center / Needs attention" title="Needs your attention" sub="Things that will cost money if nobody acts" />
      <div className="grid gap-[18px]" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(320px, 100%), 1fr))' }}>
        {items.map((x) => <LinkCard key={x.title} icon={x.icon} iconBg={x.bg} iconFg={x.fg} title={x.title} sub={x.sub} onClick={() => nav(x.to)} />)}
      </div>
      {items.length === 0 && <div className="text-ink-muted">All clear — nothing needs attention.</div>}
    </>
  );
}

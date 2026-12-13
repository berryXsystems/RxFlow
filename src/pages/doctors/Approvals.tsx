import * as React from 'react';
import { toast } from 'sonner';
import { useDB, useD, useDispatch } from '@/store';
import { PageHeader, Pill, Button, Empty, Avatar, Segmented } from '@/components/ui';
import { fdate, fdatetime, initials } from '@/lib/format';
import { mrName } from '@/lib/biz';

export default function DoctorApprovals({ crumb = 'Doctors / Pending approvals' }: { crumb?: string }) {
  const db = useDB();
  const D = useD();
  const dispatch = useDispatch();
  const [tab, setTab] = React.useState<'pending' | 'decided'>('pending');
  const pending = db.doctors.filter((d) => d.status === 'pending').sort((a, b) => b.addedOn.localeCompare(a.addedOn));
  const decided = db.doctors.filter((d) => d.decidedOn && d.status !== 'pending').sort((a, b) => (b.decidedOn ?? '').localeCompare(a.decidedOn ?? '')).slice(0, 30);
  const decide = (id: string, decision: 'approved' | 'rejected') => {
    const d = D.doctor.get(id)!;
    dispatch('decideDoctor', { doctorId: id, decision });
    toast.success(decision === 'approved' ? 'Doctor approved' : 'Doctor rejected', { description: decision === 'approved' ? `${d.name} is now in ${mrName(D, d.mrId)}'s list and directory` : `${mrName(D, d.mrId)} will see this in the CBO app` });
  };
  const list = tab === 'pending' ? pending : decided;
  return (
    <>
      <PageHeader crumb={crumb} title="Doctor approvals" sub="New doctors added by MRs in the CBO app wait here until HQ approves them"
        right={<Segmented value={tab} onChange={setTab} options={[{ value: 'pending', label: `Pending (${pending.length})` }, { value: 'decided', label: 'Recently decided' }]} />} />
      {!list.length ? (
        <div className="cd"><Empty title="Nothing waiting" sub="When an MR adds a new doctor in the CBO app it shows up here." /></div>
      ) : (
        <div className="grid gap-3.5 md:grid-cols-2">
          {list.map((d) => (
            <div key={d.id} className="cd flex flex-col gap-3 p-5">
              <div className="flex items-start gap-3">
                <Avatar initials={initials(d.name.replace('Dr. ', ''))} color="#0369A1" size={40} />
                <div className="min-w-0 flex-1">
                  <div className="font-display text-[16px] font-semibold">{d.name}</div>
                  <div className="text-[13px] text-ink-muted">{d.speciality} · {d.area}, {d.hq} · {d.phone}</div>
                </div>
                {d.status !== 'pending' && <Pill tone={d.status === 'approved' ? 'green' : 'red'}>{d.status === 'approved' ? 'Approved' : 'Rejected'}</Pill>}
              </div>
              <div className="rounded-xl bg-page px-3 py-2 text-[13px] text-ink-muted">Added by <b className="text-ink">{mrName(D, d.mrId)}</b> on {fdatetime(d.addedOn)}{d.decidedOn ? ` · decided ${fdate(d.decidedOn)} by ${d.decidedBy}` : ''}</div>
              {d.status === 'pending' && (
                <div className="flex gap-2">
                  <Button className="flex-1" onClick={() => decide(d.id, 'approved')}>Approve</Button>
                  <Button className="flex-1" variant="secondary" onClick={() => decide(d.id, 'rejected')}>Reject</Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </>
  );
}

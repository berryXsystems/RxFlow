import * as React from 'react';
import { toast } from 'sonner';
import { useDB, useDispatch } from '@/store';
import { PageHeader, Section, Pill, Avatar, Button, Modal, Field, Input, Select, Segmented } from '@/components/ui';
import { fdatetime } from '@/lib/format';
import { PERM_AREAS } from '@/data/catalog';
import { cn } from '@/lib/utils';

const LV = { none: { l: 'No access', c: 'bg-[#EEF2F5] text-ink-muted' }, view: { l: 'View', c: 'bg-blue-soft text-blue' }, edit: { l: 'Edit', c: 'bg-mint-soft text-teal' } } as const;
const NEXT = { none: 'view', view: 'edit', edit: 'none' } as const;

export default function UsersRoles() {
  const db = useDB();
  const dispatch = useDispatch();
  const [tab, setTab] = React.useState<'users' | 'roles'>('users');
  const [open, setOpen] = React.useState(false);
  const [f, setF] = React.useState({ name: '', email: '', role: 'Billing' });
  return (
    <>
      <PageHeader crumb="Settings / Users & roles" title="Users & roles" sub="Who can see and change what · click a permission to change it"
        right={<div className="flex gap-2"><Segmented value={tab} onChange={setTab} options={[{ value: 'users', label: `Users (${db.users.length})` }, { value: 'roles', label: 'Roles & permissions' }]} /><Button onClick={() => setOpen(true)}>+ Invite user</Button></div>} />
      {tab === 'users' ? (
        <section className="cd overflow-x-auto">
          <table className="t w-full min-w-[640px] text-sm">
            <thead><tr>{['User', 'Role', 'Email', 'Last active', 'Status'].map((h, i) => <th key={h} className={cn('border-b border-line bg-thead px-3.5 py-[11px] text-left text-xs font-semibold uppercase tracking-[.4px] text-ink-muted', i === 0 && 'pl-5')}>{h}</th>)}</tr></thead>
            <tbody>{db.users.map((u) => (
              <tr key={u.id}>
                <th scope="row" className="border-b border-line-soft py-3 pl-5 pr-3.5 text-left font-semibold"><span className="flex items-center gap-2.5"><Avatar initials={u.initials} size={30} color="#0F766E" />{u.name}</span></th>
                <td className="border-b border-line-soft px-3.5 py-3">{u.role}</td>
                <td className="border-b border-line-soft px-3.5 py-3 text-ink-muted">{u.email}</td>
                <td className="border-b border-line-soft px-3.5 py-3 text-ink-muted">{u.status === 'Invited' ? '—' : fdatetime(u.lastActive)}</td>
                <td className="border-b border-line-soft px-3.5 py-3"><Pill tone={u.status === 'Active' ? 'green' : 'amber'}>{u.status === 'Invited' ? 'Invite sent' : 'Active'}</Pill></td>
              </tr>
            ))}</tbody>
          </table>
        </section>
      ) : (
        <Section pad={false}>
          <div className="overflow-x-auto">
            <table className="t w-full min-w-[900px] text-[13px]">
              <thead><tr><th className="sticky left-0 border-b border-line bg-thead py-3 pl-5 pr-3 text-left text-xs font-semibold uppercase text-ink-muted">Role</th>{PERM_AREAS.map((a) => <th key={a} className="border-b border-line bg-thead px-1.5 py-3 text-center text-[11px] font-semibold text-ink-muted">{a}</th>)}</tr></thead>
              <tbody>{db.roles.map((r) => (
                <tr key={r.id}>
                  <th scope="row" className="sticky left-0 border-b border-line-soft bg-white py-3 pl-5 pr-3 text-left"><div className="font-semibold">{r.name}</div><div className="text-xs font-normal text-ink-muted">{r.description}</div></th>
                  {PERM_AREAS.map((a) => {
                    const v = r.perms[a] ?? 'none';
                    const locked = r.id === 'r1';
                    return (
                      <td key={a} className="border-b border-line-soft px-1 py-2 text-center">
                        <button type="button" disabled={locked} title={locked ? 'The owner always has full access' : 'Click to change'} onClick={() => { dispatch('setPerm', { roleId: r.id, area: a, value: NEXT[v] }); toast.success('Permission changed', { description: `${r.name} · ${a}: ${LV[v].l} → ${LV[NEXT[v]].l}` }); }}
                          className={cn('rounded-full px-2 py-1 text-[11px] font-bold', LV[v].c, !locked && 'hover:ring-2 hover:ring-teal/30')}>{LV[v].l}</button>
                      </td>
                    );
                  })}
                </tr>
              ))}</tbody>
            </table>
          </div>
        </Section>
      )}
      <Modal open={open} onOpenChange={setOpen} title="Invite a user" sub="Demo only — no email is sent." footer={<><Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button><Button disabled={f.name.length < 3 || !/^\S+@\S+\.\S+$/.test(f.email)} onClick={() => { dispatch('inviteUser', f); toast.success('Invite recorded', { description: `${f.name} · ${f.role}` }); setOpen(false); setF({ name: '', email: '', role: 'Billing' }); }}>Send invite</Button></>}>
        <div className="flex flex-col gap-4">
          <Field label="Full name"><Input value={f.name} placeholder="e.g. Priya Nair" onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
          <Field label="Work email"><Input type="email" value={f.email} placeholder="name@demolifesciences.example" onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
          <Field label="Role"><Select value={f.role} onChange={(v) => setF({ ...f, role: v })} options={db.roles.map((r) => ({ value: r.name, label: r.name }))} /></Field>
        </div>
      </Modal>
    </>
  );
}

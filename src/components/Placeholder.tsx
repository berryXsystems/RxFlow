import { useLocation, useNavigate } from 'react-router-dom';
import { Hammer } from 'lucide-react';
import { findScreen } from '@/nav';
import { PageHeader, Section, Button } from './ui';

export function Placeholder() {
  const { pathname } = useLocation();
  const nav = useNavigate();
  const f = findScreen(pathname);
  return (
    <>
      <PageHeader crumb={`${f?.area.title ?? ''} / ${f?.item?.label ?? ''}`} title={f?.item?.title ?? 'Coming soon'} sub={f?.item?.question} />
      <Section>
        <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-mint-soft text-teal"><Hammer size={24} /></span>
          <div className="font-display text-xl font-bold">This screen is being set up</div>
          <p className="m-0 max-w-md text-sm text-ink-muted">It will read the same live demo data as the rest of RxFlow. Meanwhile, the Command Center already updates from every action.</p>
          <Button onClick={() => nav('/home')}>Go to Command Center</Button>
        </div>
      </Section>
    </>
  );
}

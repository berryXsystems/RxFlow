import * as React from 'react';
import * as Popover from '@radix-ui/react-popover';
import { DayPicker, type DateRange as DR } from 'react-day-picker';
import { format, parseISO } from 'date-fns';
import { CalendarDays } from 'lucide-react';
import 'react-day-picker/dist/style.css';
import { useUI, type RangeKey } from '@/store/ui';
import { LAUNCH, TODAY } from '@/lib/clock';
import { cn } from '@/lib/utils';
import { Button } from './ui';

const OPTS: { k: RangeKey; l: string }[] = [
  { k: 'd7', l: '7D' }, { k: 'd15', l: '15D' }, { k: 'm1', l: '1M' }, { k: 'm2', l: '2M' }, { k: 'all', l: 'Since start' },
];

export function DateRangeControl({ compact }: { compact?: boolean }) {
  const { range, setRange, customFrom, customTo, setCustom } = useUI();
  const [open, setOpen] = React.useState(false);
  const [sel, setSel] = React.useState<DR | undefined>({ from: parseISO(customFrom), to: parseISO(customTo) });
  const btn = (active: boolean) => cn('seg rounded-[10px] font-semibold', compact ? 'px-3 py-2 text-[13px]' : 'px-[13px] py-[9px] text-sm', active ? 'bg-teal text-white hover:!text-white' : 'text-ink-2');
  return (
    <div role="group" aria-label="Date range" data-tour="range" className="flex flex-wrap gap-0.5 rounded-[14px] border border-line bg-white p-[5px] shadow-card">
      {OPTS.map((o) => (
        <button key={o.k} type="button" aria-pressed={range === o.k} className={btn(range === o.k)} onClick={() => setRange(o.k)}>{o.l}</button>
      ))}
      <Popover.Root open={open} onOpenChange={setOpen}>
        <Popover.Trigger asChild>
          <button type="button" aria-pressed={range === 'custom'} className={cn(btn(range === 'custom'), 'inline-flex items-center gap-1.5')}>
            {range === 'custom' ? <><CalendarDays size={14} /> {format(parseISO(customFrom), 'd MMM')} – {format(parseISO(customTo), 'd MMM')}</> : <>Custom ▾</>}
          </button>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content align="end" sideOffset={8} className="z-50 rounded-[18px] border border-line bg-white p-4 shadow-lift">
            <div className="mb-2 text-sm font-semibold">Pick a date range</div>
            <DayPicker mode="range" selected={sel} onSelect={setSel} defaultMonth={TODAY} fromDate={LAUNCH} toDate={TODAY} numberOfMonths={1} weekStartsOn={1} />
            <div className="mt-2 flex items-center justify-between gap-3">
              <span className="text-[13px] text-ink-muted">{sel?.from ? format(sel.from, 'd MMM yyyy') : '—'} → {sel?.to ? format(sel.to, 'd MMM yyyy') : '—'}</span>
              <Button size="sm" disabled={!sel?.from} onClick={() => {
                if (!sel?.from) return;
                setCustom(format(sel.from, 'yyyy-MM-dd'), format(sel.to ?? sel.from, 'yyyy-MM-dd'));
                setOpen(false);
              }}>Apply</Button>
            </div>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </div>
  );
}

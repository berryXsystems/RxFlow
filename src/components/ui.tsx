import * as React from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { X, ArrowRight, Inbox } from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

/* ---------- typography & layout ---------- */
export function PageHeader({ crumb, title, sub, right }: { crumb?: string; title: React.ReactNode; sub?: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {crumb && <div className="text-[13px] text-ink-muted">{crumb}</div>}
        <h1 className="font-display mt-1.5 text-[26px] font-bold leading-tight tracking-[-1px] sm:text-[32px]">{title}</h1>
        {sub && <div className="mt-1.5 text-[15px] text-ink-muted">{sub}</div>}
      </div>
      {right}
    </div>
  );
}

export function Section({ title, right, children, className, pad = true, dark }: { title?: React.ReactNode; right?: React.ReactNode; children: React.ReactNode; className?: string; pad?: boolean; dark?: boolean }) {
  return (
    <section className={cn('min-w-0 rounded-[22px]', dark ? 'bg-teal-deep text-white' : 'bg-white shadow-card', pad && 'p-6', className)}>
      {(title || right) && (
        <div className={cn('flex flex-wrap items-baseline justify-between gap-2', pad ? 'mb-4' : 'px-5 py-[18px]')}>
          {title && <h2 className="font-display m-0 text-lg font-bold">{title}</h2>}
          {right}
        </div>
      )}
      {children}
    </section>
  );
}

export function Kpi({ label, value, note, tone = 'green', size = 'lg', onClick }: { label: string; value: React.ReactNode; note?: React.ReactNode; tone?: 'green' | 'red' | 'amber' | 'blue' | 'muted' | 'plain'; size?: 'lg' | 'md'; onClick?: () => void }) {
  const toneCls = { green: 'text-green bg-green-soft', red: 'text-red bg-red-soft', amber: 'text-amber bg-amber-soft', blue: 'text-blue bg-blue-soft', muted: 'text-ink-muted bg-field', plain: '' }[tone];
  return (
    <div onClick={onClick} className={cn('cd rounded-[20px] bg-white shadow-card', size === 'lg' ? 'px-6 py-[22px]' : 'px-[22px] py-5', onClick && 'cursor-pointer')}>
      <div className="text-sm font-medium text-ink-muted">{label}</div>
      <div className={cn('font-display font-bold tracking-[-1px]', size === 'lg' ? 'mt-2.5 text-[30px] sm:text-[34px]' : 'mt-2 text-[28px] sm:text-[30px]')}>{value}</div>
      {note != null && (tone === 'plain' ? <div className="mt-1 text-[13px] text-ink-muted">{note}</div> : <div className={cn('mt-2.5 inline-block rounded-full px-[9px] py-[3px] text-[13px] font-bold', toneCls)}>{note}</div>)}
    </div>
  );
}

export function KpiGrid({ children, min = 230 }: { children: React.ReactNode; min?: number }) {
  return <div className="grid gap-[18px]" style={{ gridTemplateColumns: `repeat(auto-fit, minmax(min(${min}px, 100%), 1fr))` }}>{children}</div>;
}

export type Tone = 'teal' | 'green' | 'amber' | 'blue' | 'red' | 'violet' | 'slate';
export const toneClass: Record<Tone, string> = {
  teal: 'text-teal bg-mint-soft', green: 'text-green bg-green-soft', amber: 'text-amber bg-amber-soft', blue: 'text-blue bg-blue-soft',
  red: 'text-red bg-red-soft', violet: 'text-violet bg-violet-soft', slate: 'text-slate bg-field',
};
export function Pill({ tone = 'teal', children, className }: { tone?: Tone; children: React.ReactNode; className?: string }) {
  return <span className={cn('inline-block whitespace-nowrap rounded-full px-[9px] py-[3px] text-xs font-bold', toneClass[tone], className)}>{children}</span>;
}

export function Avatar({ initials, color = '#0369A1', size = 30 }: { initials: string; color?: string; size?: number }) {
  return (
    <span className="flex flex-none items-center justify-center rounded-full font-bold text-white" style={{ width: size, height: size, background: color, fontSize: size < 34 ? 11 : 14 }}>
      {initials}
    </span>
  );
}

type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'dark'; size?: 'sm' | 'md' | 'lg'; icon?: React.ReactNode };
export const Button = React.forwardRef<HTMLButtonElement, BtnProps>(({ variant = 'primary', size = 'md', icon, className, children, ...rest }, ref) => (
  <button
    ref={ref}
    {...rest}
    className={cn(
      'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[10px] font-semibold transition-colors disabled:opacity-50',
      size === 'sm' && 'px-3 py-2 text-[13px]',
      size === 'md' && 'px-3.5 py-2.5 text-[13px]',
      size === 'lg' && 'rounded-xl px-5 py-3 text-sm',
      variant === 'primary' && 'bg-teal text-white hover:bg-[#0d6961]',
      variant === 'secondary' && 'border border-line bg-white text-ink-2 hover:border-teal hover:text-teal',
      variant === 'ghost' && 'bg-transparent text-teal hover:bg-mint-hover',
      variant === 'danger' && 'border border-line bg-white text-red hover:border-red hover:bg-red-soft',
      variant === 'dark' && 'bg-teal-deep text-white hover:bg-teal-rail',
      className,
    )}
  >
    {icon}
    {children}
  </button>
));
Button.displayName = 'Button';

export function Progress({ value, color = '#0F766E', h = 6, track = '#EEF2F5' }: { value: number; color?: string; h?: number; track?: string }) {
  return (
    <div className="w-full rounded-full" style={{ height: h, background: track }}>
      <motion.div className="rounded-full" style={{ height: h, background: color }} initial={{ width: 0 }} animate={{ width: `${Math.max(0, Math.min(100, value))}%` }} transition={{ duration: 0.6, ease: 'easeOut' }} />
    </div>
  );
}

export function BarRow({ label, value, pct, color = '#0F766E', h = 6 }: { label: React.ReactNode; value: React.ReactNode; pct: number; color?: string; h?: number }) {
  return (
    <div className="text-sm">
      <div className="flex justify-between gap-3"><span className="min-w-0 truncate">{label}</span><b className="whitespace-nowrap">{value}</b></div>
      <div className="mt-1.5"><Progress value={pct} color={color} h={h} /></div>
    </div>
  );
}

export function Segmented<T extends string>({ value, options, onChange, size = 'md', ariaLabel }: { value: T; options: { value: T; label: React.ReactNode }[]; onChange: (v: T) => void; size?: 'sm' | 'md'; ariaLabel?: string }) {
  return (
    <div role="group" aria-label={ariaLabel} className="flex flex-wrap gap-0.5 rounded-[14px] border border-line bg-white p-[5px] shadow-card">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={cn('seg rounded-[10px] font-semibold', size === 'md' ? 'px-[13px] py-[9px] text-sm' : 'px-3 py-1.5 text-[13px]', o.value === value ? 'bg-teal text-white hover:!text-white' : 'text-ink-2')}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Chips<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}
          className={cn('rounded-[10px] border px-3 py-2 text-[13px] font-semibold', o.value === value ? 'border-teal bg-mint-soft text-teal' : 'border-line bg-white text-ink-2 hover:border-teal')}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Empty({ title, sub, action }: { title: string; sub?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-14 text-center">
      <span className="mb-1 flex h-12 w-12 items-center justify-center rounded-2xl bg-mint-soft text-teal"><Inbox size={22} /></span>
      <div className="font-display text-base font-bold">{title}</div>
      {sub && <div className="max-w-sm text-sm text-ink-muted">{sub}</div>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function Skeleton({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return <div className={cn('skeleton', className)} style={style} />;
}

export function LinkCard({ icon, iconBg, iconFg, title, sub, onClick }: { icon: React.ReactNode; iconBg: string; iconFg: string; title: React.ReactNode; sub: React.ReactNode; onClick?: () => void }) {
  return (
    <button type="button" onClick={onClick} className="cd flex items-center gap-4 rounded-[20px] bg-white px-[22px] py-5 text-left text-ink shadow-card">
      <span className="flex h-12 w-12 flex-none items-center justify-center rounded-[14px]" style={{ background: iconBg, color: iconFg }}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-base font-bold">{title}</span>
        <span className="text-sm text-ink-muted">{sub}</span>
      </span>
      <ArrowRight size={18} className="flex-none text-teal" />
    </button>
  );
}

/* ---------- form ---------- */
export function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-xs font-semibold text-ink-muted">{label}</span>
      {children}
      {hint && <span className="text-xs text-ink-muted">{hint}</span>}
    </label>
  );
}
export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>((p, ref) => <input ref={ref} {...p} className={cn('input', p.className)} />);
Input.displayName = 'Input';
export function Select({ value, onChange, options, className, ariaLabel }: { value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; className?: string; ariaLabel?: string }) {
  return (
    <select aria-label={ariaLabel} value={value} onChange={(e) => onChange(e.target.value)} className={cn('input cursor-pointer appearance-none bg-[length:16px] bg-[right_10px_center] bg-no-repeat pr-8', className)}
      style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%235B6B7A' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")" }}>
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}

/* ---------- overlays ---------- */
export function Drawer({ open, onOpenChange, title, sub, children, footer, wide }: { open: boolean; onOpenChange: (o: boolean) => void; title: React.ReactNode; sub?: React.ReactNode; children: React.ReactNode; footer?: React.ReactNode; wide?: boolean }) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[rgba(11,59,55,.28)] backdrop-blur-[1px] data-[state=open]:animate-[fade_.2s]" />
        <Dialog.Content className={cn('fixed inset-y-0 right-0 z-50 flex w-full flex-col bg-white shadow-2xl outline-none data-[state=open]:animate-[slide_.25s_ease-out]', wide ? 'max-w-[720px]' : 'max-w-[520px]')}>
          <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-5">
            <div className="min-w-0">
              <Dialog.Title className="font-display m-0 text-xl font-bold">{title}</Dialog.Title>
              {sub ? <Dialog.Description className="mt-1 text-sm text-ink-muted">{sub}</Dialog.Description> : <Dialog.Description className="sr-only">Details</Dialog.Description>}
            </div>
            <Dialog.Close aria-label="Close" className="flex h-9 w-9 flex-none items-center justify-center rounded-[10px] border border-line text-ink-2 hover:border-teal hover:text-teal"><X size={18} /></Dialog.Close>
          </div>
          <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
          {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line px-6 py-4">{footer}</div>}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function Modal({ open, onOpenChange, title, sub, children, footer }: { open: boolean; onOpenChange: (o: boolean) => void; title: React.ReactNode; sub?: React.ReactNode; children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[rgba(11,59,55,.28)]" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 max-h-[90vh] w-[calc(100%-32px)] max-w-[560px] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-[22px] bg-white p-6 shadow-2xl outline-none">
          <Dialog.Title className="font-display m-0 text-xl font-bold">{title}</Dialog.Title>
          {sub ? <Dialog.Description className="mt-1 text-sm text-ink-muted">{sub}</Dialog.Description> : <Dialog.Description className="sr-only">Dialog</Dialog.Description>}
          <div className="mt-5">{children}</div>
          {footer && <div className="mt-6 flex flex-wrap justify-end gap-2">{footer}</div>}
          <Dialog.Close aria-label="Close" className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-[10px] text-ink-muted hover:bg-field"><X size={18} /></Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function DL({ rows }: { rows: [React.ReactNode, React.ReactNode][] }) {
  return (
    <dl className="grid grid-cols-[minmax(110px,40%)_1fr] gap-x-4 gap-y-2.5 text-sm">
      {rows.map(([k, v], i) => (
        <React.Fragment key={i}>
          <dt className="text-ink-muted">{k}</dt>
          <dd className="m-0 font-medium">{v}</dd>
        </React.Fragment>
      ))}
    </dl>
  );
}

export function Stat({ label, value, sub }: { label: string; value: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-page p-4">
      <div className="text-xs font-semibold text-ink-muted">{label}</div>
      <div className="font-display mt-1.5 text-[22px] font-bold">{value}</div>
      {sub && <div className="text-[13px] text-ink-muted">{sub}</div>}
    </div>
  );
}

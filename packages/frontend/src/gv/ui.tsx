import { useEffect, useRef, type ReactNode } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';

import { cn } from '@/lib/utils';
import { riskTone, statusTone } from './domain';
import type { Toast } from './toast';

export function Panel({ title, subtitle, action, children, className, flush }: {
  title?: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  flush?: boolean;
}) {
  return (
    <section className={cn('min-w-0 rounded-[12px] bg-card px-500 shadow-[var(--shadow-card)]', className)}>
      {title ? (
        <header className="flex items-start justify-between gap-300 pt-400 pb-100">
          <div>
            <h2 className="font-heading text-500 font-normal">{title}</h2>
            {subtitle ? <p className="text-200 text-muted-foreground">{subtitle}</p> : null}
          </div>
          {action}
        </header>
      ) : null}
      <div className={cn(!flush ? 'pb-500 pt-300' : '-mx-500 pb-100 pt-200')}>{children}</div>
    </section>
  );
}

export function Kpi({ label, value, hint, tone, onClick }: {
  label: string;
  value: string;
  hint?: string;
  tone?: string;
  onClick?: () => void;
}) {
  const body = (
    <>
      <div className="text-300 font-semibold leading-tight">{label}</div>
      <div className={cn('mt-auto pt-400 text-right font-heading text-[length:var(--text-hero-900)] font-light leading-none tabular-nums', tone)}>{value}</div>
      {hint ? <div className="mt-100 text-right text-100 text-muted-foreground">{hint}</div> : null}
    </>
  );
  const cls = 'flex min-h-[128px] min-w-0 flex-col justify-start rounded-[3px] bg-card p-400 text-left shadow-[0_1px_4px_rgb(22_64_90/0.25)]';
  return onClick ? (
    <button type="button" onClick={onClick} className={cn(cls, 'hover:shadow-[0_3px_10px_rgb(22_64_90/0.3)] focus-visible:outline-2 focus-visible:outline-ring')}>
      {body}
    </button>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export function RiskBadge({ level }: { level: string }) {
  if (!level) return <span className="text-muted-foreground">—</span>;
  return (
    <span className={cn('inline-block rounded-full px-300 py-[1px] text-100 font-semibold text-white', riskTone(level).fill)}>
      {level}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  if (!status) return <span className="text-muted-foreground">—</span>;
  const tone = statusTone(status).split(' ').filter((c) => c.startsWith('text-')).join(' ');
  return (
    <span className={cn('inline-flex items-center gap-100 whitespace-nowrap text-200', tone)}>
      <span className="size-[7px] rounded-full bg-current" aria-hidden="true" />
      {status}
    </span>
  );
}

export function Button({ variant = 'secondary', className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
}) {
  return (
    <button
      type="button"
      {...props}
      className={cn(
        'inline-flex items-center justify-center gap-200 whitespace-nowrap rounded-[3px] px-400 py-[8px] text-200 font-medium outline-none transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
        variant === 'primary' && 'bg-primary text-primary-foreground hover:brightness-110',
        variant === 'secondary' && 'border border-primary bg-transparent text-primary hover:bg-hover',
        variant === 'ghost' && 'text-foreground hover:bg-hover',
        variant === 'danger' && 'bg-destructive text-destructive-foreground hover:brightness-110',
        className
      )}
    />
  );
}

export const fieldCls =
  'w-full rounded-[3px] border border-input bg-card px-200 py-[7px] text-400 outline-none focus:border-foreground sm:text-300 aria-[invalid=true]:border-destructive';

export interface Datum {
  label: string;
  value: number;
  tone?: string;
}

/** Horizontal bar list. Bars are buttons when onSelect is given. */
export function BarList({ data, format, onSelect, labelWidth = 120 }: {
  data: Datum[];
  format(n: number): string;
  onSelect?(label: string): void;
  labelWidth?: number;
}) {
  const max = Math.max(...data.map((d) => d.value), 0) || 1;
  if (data.length === 0) return <p className="text-200 text-muted-foreground">Aucune donnée.</p>;
  return (
    <ul className="space-y-200">
      {data.map((d) => {
        const row = (
          <>
            <span className="truncate text-200 text-muted-foreground" style={{ width: labelWidth }} title={d.label}>
              {d.label}
            </span>
            <span className="flex min-w-0 flex-1 items-center gap-200">
              <span className="h-[12px] min-w-[2px] rounded-none" style={{ width: `${(d.value / max) * 100}%` }}>
                <span className={cn('block h-full w-full rounded-none', d.tone ?? 'bg-primary')} />
              </span>
              <span className="whitespace-nowrap text-100 font-semibold tabular-nums">{format(d.value)}</span>
            </span>
          </>
        );
        return (
          <li key={d.label}>
            {onSelect ? (
              <button
                type="button"
                onClick={() => onSelect(d.label)}
                className="flex w-full items-center gap-200 rounded-none text-left hover:bg-hover focus-visible:outline-2 focus-visible:outline-ring"
                title={`${d.label}: ${format(d.value)}`}
              >
                {row}
              </button>
            ) : (
              <div className="flex items-center gap-200" title={`${d.label}: ${format(d.value)}`}>
                {row}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Vertical column chart (used for distributions). */
export function Columns({ data, format, onSelect }: {
  data: Datum[];
  format(n: number): string;
  onSelect?(label: string): void;
}) {
  const max = Math.max(...data.map((d) => d.value), 0) || 1;
  return (
    <div className="flex h-[168px] items-end gap-200" role="list">
      {data.map((d) => (
        <button
          key={d.label}
          type="button"
          role="listitem"
          disabled={!onSelect}
          onClick={() => onSelect?.(d.label)}
          title={`${d.label}: ${format(d.value)}`}
          className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-100 disabled:cursor-default"
        >
          <span className="text-100 font-semibold tabular-nums">{format(d.value)}</span>
          <span
            className={cn('w-full max-w-[44px] group-enabled:group-hover:brightness-110', d.tone ?? 'bg-primary')}
            style={{ height: `${Math.max((d.value / max) * 120, d.value ? 3 : 1)}px` }}
          />
          <span className="w-full truncate text-center text-100 text-muted-foreground">{d.label}</span>
        </button>
      ))}
    </div>
  );
}

/** Donut with legend; segment colors come from token classes via currentColor. */
export function Donut({ data, center, onSelect }: {
  data: Datum[];
  center: string;
  onSelect?(label: string): void;
}) {
  const total = data.reduce((s, d) => s + d.value, 0) || 1;
  const r = 52;
  const C = 2 * Math.PI * r;
  const segments = data.map((d, i) => ({
    d,
    len: (d.value / total) * C,
    offset: data.slice(0, i).reduce((s, x) => s + (x.value / total) * C, 0),
  }));
  return (
    <div className="flex items-center gap-500">
      <svg viewBox="0 0 140 140" className="size-[132px] shrink-0 -rotate-90" aria-hidden="true">
        <circle cx="70" cy="70" r={r} fill="none" strokeWidth="18" className="stroke-muted" />
        {segments.map(({ d, len, offset }) => (
            <circle
              key={d.label}
              cx="70"
              cy="70"
              r={r}
              fill="none"
              strokeWidth="18"
              stroke="currentColor"
              className={(d.tone ?? 'bg-primary').replace('bg-', 'text-')}
              strokeDasharray={`${len} ${C - len}`}
              strokeDashoffset={-offset}
            />
        ))}
        <text x="70" y="70" textAnchor="middle" dominantBaseline="central" className="rotate-90 fill-foreground text-[22px] font-semibold" style={{ transformOrigin: '70px 70px' }}>
          {center}
        </text>
      </svg>
      <ul className="min-w-0 flex-1 space-y-100">
        {data.map((d) => (
          <li key={d.label}>
            <button
              type="button"
              disabled={!onSelect}
              onClick={() => onSelect?.(d.label)}
              className="flex w-full items-center justify-between gap-200 rounded-none px-100 py-[2px] text-200 enabled:hover:bg-hover"
            >
              <span className="flex items-center gap-200">
                <span className={cn('size-[10px] rounded-none', d.tone ?? 'bg-primary')} aria-hidden="true" />
                {d.label}
              </span>
              <span className="font-semibold tabular-nums">
                {d.value} <span className="font-normal text-muted-foreground">({Math.round((d.value / total) * 100)}%)</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Modal({ title, children, footer, onClose, labelledBy = 'modal-title' }: {
  title: string;
  children: ReactNode;
  footer: ReactNode;
  onClose(): void;
  labelledBy?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('button, input, select')?.focus();
  }, []);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-chrome/40 p-400" onKeyDown={(e) => e.key === 'Escape' && onClose()}>
      <div ref={ref} role="alertdialog" aria-modal="true" aria-labelledby={labelledBy} className="w-full max-w-[440px] rise-in rounded-[12px] bg-card shadow-[var(--shadow-float)]">
        <div className="px-500 pb-300 pt-500">
          <h2 id={labelledBy} className="font-heading text-500 font-normal">{title}</h2>
          <div className="mt-200 text-300 text-muted-foreground">{children}</div>
        </div>
        <div className="flex justify-end gap-200 border-t border-border px-500 py-300">{footer}</div>
      </div>
    </div>
  );
}

export function ToastHost({ toasts, dismiss }: { toasts: Toast[]; dismiss(id: number): void }) {
  return (
    <div className="pointer-events-none fixed bottom-400 right-400 z-[60] flex w-[min(380px,calc(100vw-32px))] flex-col gap-200" aria-live="polite">
      {toasts.map((t) => (
        <div
          key={t.id}
          role={t.kind === 'error' ? 'alert' : 'status'}
          className={cn(
            'rise-in pointer-events-auto flex items-start gap-200 rounded-[6px] border-l-4 border-y border-r bg-card px-300 py-200 text-200 shadow-[var(--shadow-lift)]',
            t.kind === 'success' ? 'border-ok' : 'border-destructive'
          )}
        >
          {t.kind === 'success' ? <CheckCircle2 className="mt-[1px] icon-size-200 shrink-0 text-ok" /> : <AlertCircle className="mt-[1px] icon-size-200 shrink-0 text-destructive" />}
          <span className="flex-1 break-words">{t.text}</span>
          <button type="button" onClick={() => dismiss(t.id)} className="text-muted-foreground hover:text-foreground" aria-label="Dismiss">
            <X className="icon-size-100" />
          </button>
        </div>
      ))}
    </div>
  );
}

export function EmptyNote({ children }: { children: ReactNode }) {
  return <p className="px-400 py-600 text-center text-300 text-muted-foreground">{children}</p>;
}

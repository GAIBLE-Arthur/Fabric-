import { useState, type ReactNode } from 'react';
import { ChevronDown, Minus, Plus, X } from 'lucide-react';

import { cn } from '@/lib/utils';
import {
  RISK_LABEL,
  RISK_LEVELS,
  STATUSES,
  STATUS_LABEL,
  type ComponentInput,
  type ComponentRow,
} from '@/services/components.service';
import { STATUS_TONE, coverage, isPending, qty, stepFor } from './format';

export function Portlet({ title, action, children, className, bodyClassName }: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={cn('flex min-w-0 flex-col rounded-lg border border-border bg-card', className)}>
      <header className="flex items-center justify-between gap-200 border-b border-border px-300 py-200">
        <h2 className="text-300 font-semibold">{title}</h2>
        {action}
      </header>
      <div className={cn('min-w-0 flex-1 p-300', bodyClassName)}>{children}</div>
    </section>
  );
}

export function StockMeter({ c }: { c: ComponentRow }) {
  const scale = Math.max(c.reorderPoint * 2, 1);
  const ratio = Math.min(c.stockQty / scale, 1);
  const level = coverage(c);
  return (
    <div className="relative h-100 w-full overflow-hidden rounded-sm bg-muted" aria-hidden="true">
      <div
        className={cn(
          'h-full transition-[width] duration-300',
          level === 'rupture' ? 'bg-crit' : level === 'bas' ? 'bg-warn' : 'bg-ok'
        )}
        style={{ width: `${ratio * 100}%` }}
      />
      {c.reorderPoint > 0 ? <div className="absolute inset-y-0 left-1/2 w-px bg-foreground/40" /> : null}
    </div>
  );
}

export function StockControl({ c, onChange }: { c: ComponentRow; onChange(next: number): void }) {
  const step = stepFor(c);
  const busy = isPending(c);
  const btn =
    'flex size-[30px] shrink-0 items-center justify-center rounded-md border border-border bg-card hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-40';
  return (
    <div className="flex items-center gap-200">
      <button
        type="button"
        className={btn}
        disabled={busy || c.stockQty === 0}
        onClick={() => onChange(Math.max(0, c.stockQty - step))}
        aria-label={`Retirer ${step} de ${c.partNumber}`}
      >
        <Minus className="icon-size-100" />
      </button>
      <div className="w-[92px]">
        <div className="flex items-baseline justify-between">
          <span className={cn('font-numeric text-300 tabular-nums', coverage(c) !== 'ok' && 'text-crit')}>
            {qty.format(c.stockQty)}
          </span>
          <span className="font-numeric text-100 text-muted-foreground">±{qty.format(step)}</span>
        </div>
        <StockMeter c={c} />
      </div>
      <button
        type="button"
        className={btn}
        disabled={busy}
        onClick={() => onChange(c.stockQty + step)}
        aria-label={`Ajouter ${step} à ${c.partNumber}`}
      >
        <Plus className="icon-size-100" />
      </button>
    </div>
  );
}

export function StatusSelect({ c, onChange }: { c: ComponentRow; onChange(next: string): void }) {
  const tone = STATUS_TONE[c.status] ?? 'bg-muted text-foreground';
  return (
    <label className="relative inline-flex">
      <span className="sr-only">Statut de {c.partNumber}</span>
      <select
        value={c.status}
        disabled={isPending(c)}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          'cursor-pointer appearance-none rounded-sm py-100 pl-200 pr-600 text-200 font-medium outline-none focus-visible:outline-2 focus-visible:outline-ring',
          tone
        )}
      >
        {STATUSES.map((s) => (
          <option key={s} value={s}>
            {STATUS_LABEL[s]}
          </option>
        ))}
      </select>
      <ChevronDown
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute right-100 top-1/2 icon-size-100 -translate-y-1/2',
          tone.split(' ').find((t) => t.startsWith('text-'))
        )}
      />
    </label>
  );
}

export function Bars({ data, format }: {
  data: { label: string; value: number }[];
  format(n: number): string;
}) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <ul className="space-y-200">
      {data.map((d) => (
        <li key={d.label} className="grid grid-cols-[112px_1fr] items-center gap-200">
          <span className="truncate text-200 text-muted-foreground" title={d.label}>
            {d.label}
          </span>
          <div className="flex items-center gap-200">
            <div className="h-[14px] rounded-sm bg-primary" style={{ width: `${(d.value / max) * 100}%`, minWidth: 2 }} />
            <span className="whitespace-nowrap font-numeric text-100 tabular-nums">{format(d.value)}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}

const BLANK: Record<keyof ComponentInput, string> = {
  partNumber: '',
  componentName: '',
  category: '',
  manufacturer: '',
  supplier: '',
  country: '',
  leadTimeDays: '',
  priceUSD: '',
  stockQty: '',
  reorderPoint: '',
  riskLevel: 'Low',
  status: 'Available',
};

export function AddDialog({ categories, suppliers, pending, onCancel, onSave }: {
  categories: string[];
  suppliers: string[];
  pending: boolean;
  onCancel(): void;
  onSave(v: ComponentInput): void;
}) {
  const [f, setF] = useState(BLANK);
  const set = (k: keyof ComponentInput) => (e: { target: { value: string } }) =>
    setF({ ...f, [k]: e.target.value });

  const ints = ['leadTimeDays', 'stockQty', 'reorderPoint'] as const;
  const texts = ['partNumber', 'componentName', 'category', 'manufacturer', 'supplier', 'country'] as const;
  const price = Number(f.priceUSD.replace(',', '.'));
  const valid =
    texts.every((k) => f[k].trim().length > 0) &&
    ints.every((k) => /^\d+$/.test(f[k].trim())) &&
    f.priceUSD.trim() !== '' &&
    Number.isFinite(price) &&
    price >= 0;

  const input = 'w-full rounded-md border border-input bg-background px-200 py-100 text-400 outline-none focus:border-ring sm:text-300';
  const label = 'mb-100 block text-200 text-muted-foreground';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-foreground/30 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-title"
      onKeyDown={(e) => e.key === 'Escape' && onCancel()}
    >
      <form
        className="max-h-[92dvh] w-full overflow-y-auto rounded-t-lg border border-border bg-card sm:max-w-[560px] sm:rounded-lg"
        onSubmit={(e) => {
          e.preventDefault();
          if (!valid) return;
          onSave({
            partNumber: f.partNumber.trim(),
            componentName: f.componentName.trim(),
            category: f.category.trim(),
            manufacturer: f.manufacturer.trim(),
            supplier: f.supplier.trim(),
            country: f.country.trim(),
            leadTimeDays: Number(f.leadTimeDays),
            priceUSD: price,
            stockQty: Number(f.stockQty),
            reorderPoint: Number(f.reorderPoint),
            riskLevel: f.riskLevel,
            status: f.status,
          });
        }}
      >
        <div className="flex items-center justify-between border-b border-border px-400 py-300">
          <h2 id="add-title" className="text-400 font-semibold">Nouvelle référence</h2>
          <button type="button" onClick={onCancel} className="rounded-md p-100 hover:bg-accent" aria-label="Fermer">
            <X className="icon-size-200" />
          </button>
        </div>
        <div className="grid grid-cols-2 gap-300 p-400">
          <label className="col-span-2 sm:col-span-1">
            <span className={label}>Référence</span>
            <input className={cn(input, 'font-monospace')} value={f.partNumber} onChange={set('partNumber')} maxLength={50} autoFocus />
          </label>
          <label className="col-span-2 sm:col-span-1">
            <span className={label}>Catégorie</span>
            <input className={input} value={f.category} onChange={set('category')} maxLength={50} list="erp-categories" />
          </label>
          <label className="col-span-2">
            <span className={label}>Désignation</span>
            <input className={input} value={f.componentName} onChange={set('componentName')} maxLength={100} />
          </label>
          <label>
            <span className={label}>Fabricant</span>
            <input className={input} value={f.manufacturer} onChange={set('manufacturer')} maxLength={100} />
          </label>
          <label>
            <span className={label}>Distributeur</span>
            <input className={input} value={f.supplier} onChange={set('supplier')} maxLength={100} list="erp-suppliers" />
          </label>
          <label>
            <span className={label}>Pays</span>
            <input className={input} value={f.country} onChange={set('country')} maxLength={50} />
          </label>
          <label>
            <span className={label}>Prix unitaire (USD)</span>
            <input className={input} value={f.priceUSD} onChange={set('priceUSD')} inputMode="decimal" />
          </label>
          <label>
            <span className={label}>Stock</span>
            <input className={input} value={f.stockQty} onChange={set('stockQty')} inputMode="numeric" />
          </label>
          <label>
            <span className={label}>Seuil de réappro</span>
            <input className={input} value={f.reorderPoint} onChange={set('reorderPoint')} inputMode="numeric" />
          </label>
          <label>
            <span className={label}>Délai (jours)</span>
            <input className={input} value={f.leadTimeDays} onChange={set('leadTimeDays')} inputMode="numeric" />
          </label>
          <label>
            <span className={label}>Risque</span>
            <select className={input} value={f.riskLevel} onChange={set('riskLevel')}>
              {RISK_LEVELS.map((r) => <option key={r} value={r}>{RISK_LABEL[r]}</option>)}
            </select>
          </label>
          <datalist id="erp-categories">{categories.map((c) => <option key={c} value={c} />)}</datalist>
          <datalist id="erp-suppliers">{suppliers.map((c) => <option key={c} value={c} />)}</datalist>
        </div>
        <div className="flex justify-end gap-200 border-t border-border px-400 py-300">
          <button type="button" onClick={onCancel} className="rounded-md border border-border px-300 py-100 text-300 hover:bg-accent">
            Annuler
          </button>
          <button
            type="submit"
            disabled={!valid || pending}
            className="rounded-md bg-primary px-300 py-100 text-300 font-medium text-primary-foreground disabled:opacity-40"
          >
            Enregistrer
          </button>
        </div>
      </form>
    </div>
  );
}

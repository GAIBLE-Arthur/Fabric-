import { useEffect, useMemo, useRef, useState } from 'react';
import { Pencil, X } from 'lucide-react';

import { cn } from '@/lib/utils';
import type { Component, ComponentInput } from '@/services/components.service';
import {
  DEFAULT_STATUSES,
  RISK_ORDER,
  dash,
  fmt,
  inventoryValue,
  priorityBand,
  priorityScore,
  riskReasons,
  REASON_LABEL,
  shortageQty,
  uniqueSorted,
} from './domain';
import { Button, RiskBadge, StatusBadge, fieldCls } from './ui';

export type PanelMode = { kind: 'view' | 'edit'; component: Component } | { kind: 'create' };

type Form = Record<keyof ComponentInput, string>;

const TEXT_LIMITS: [keyof ComponentInput, string, number][] = [
  ['partNumber', 'Part number', 100],
  ['description', 'Description', 300],
  ['category', 'Category', 100],
  ['manufacturer', 'Manufacturer', 120],
  ['distributor', 'Distributor', 100],
  ['country', 'Country', 80],
];
const INT_FIELDS: [keyof ComponentInput, string][] = [
  ['leadTimeDays', 'Lead time (days)'],
  ['stockQty', 'Stock quantity'],
  ['demandQty', 'Demand quantity'],
];

function toForm(c?: Component): Form {
  return {
    partNumber: c?.partNumber ?? '',
    description: c?.description ?? '',
    category: c?.category ?? '',
    manufacturer: c?.manufacturer ?? '',
    distributor: c?.distributor ?? '',
    country: c?.country ?? '',
    leadTimeDays: c?.leadTimeDays?.toString() ?? '',
    unitPrice: c?.unitPrice?.toString() ?? '',
    stockQty: c?.stockQty?.toString() ?? '',
    demandQty: c?.demandQty?.toString() ?? '',
    riskLevel: c?.riskLevel ?? '',
    status: c?.status ?? '',
  };
}

function validate(f: Form, items: Component[], selfId?: number): Partial<Record<keyof Form, string>> {
  const e: Partial<Record<keyof Form, string>> = {};
  for (const [k, label, max] of TEXT_LIMITS) {
    const v = f[k].trim();
    if (!v) e[k] = `${label} is required.`;
    else if (v.length > max) e[k] = `${label} must be ${max} characters or fewer.`;
  }
  const pn = f.partNumber.trim().toLowerCase();
  if (pn && items.some((c) => c.componentId !== selfId && c.partNumber.toLowerCase() === pn))
    e.partNumber = 'This part number already exists.';
  for (const [k, label] of INT_FIELDS) {
    const v = f[k].trim();
    if (!/^\d+$/.test(v)) e[k] = `${label} must be a whole number ≥ 0.`;
    else if (Number(v) > 2147483647) e[k] = `${label} is too large.`;
  }
  const price = f.unitPrice.trim().replace(',', '.');
  if (!/^\d+(\.\d{1,4})?$/.test(price)) e.unitPrice = 'Unit price must be ≥ 0 with at most 4 decimals.';
  else if (Number(price) >= 1e10) e.unitPrice = 'Unit price is too large.';
  if (!f.riskLevel) e.riskLevel = 'Select a risk level.';
  if (!f.status.trim()) e.status = 'Select a status.';
  return e;
}

function fromForm(f: Form): ComponentInput {
  return {
    partNumber: f.partNumber.trim(),
    description: f.description.trim(),
    category: f.category.trim(),
    manufacturer: f.manufacturer.trim(),
    distributor: f.distributor.trim(),
    country: f.country.trim(),
    leadTimeDays: Number(f.leadTimeDays),
    unitPrice: Number(f.unitPrice.replace(',', '.')),
    stockQty: Number(f.stockQty),
    demandQty: Number(f.demandQty),
    riskLevel: f.riskLevel,
    status: f.status.trim(),
  };
}

function Field({ label, error, children, className }: { label: string; error?: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={cn('block', className)}>
      <span className="mb-100 block text-200 font-medium">{label}</span>
      {children}
      {error ? <span className="mt-100 block text-100 text-destructive">{error}</span> : null}
    </label>
  );
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="py-200">
      <dt className="text-100 font-medium uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="mt-[2px] text-300">{children}</dd>
    </div>
  );
}

export function ComponentPanel({ mode, items, saving, onClose, onEdit, onSave }: {
  mode: PanelMode;
  items: Component[];
  saving: boolean;
  onClose(): void;
  onEdit(c: Component): void;
  onSave(input: ComponentInput, id?: number): Promise<boolean>;
}) {
  const current = mode.kind === 'create' ? undefined : mode.component;
  const [form, setForm] = useState<Form>(() => toForm(current));
  const [touched, setTouched] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('input, button')?.focus();
  }, [mode.kind]);

  const errors = useMemo(() => validate(form, items, current?.componentId), [form, items, current]);
  const valid = Object.keys(errors).length === 0;
  const statuses = useMemo(() => [...new Set([...uniqueSorted(items, (c) => c.status), ...DEFAULT_STATUSES])], [items]);
  const set = (k: keyof Form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });
  const err = (k: keyof Form) => (touched ? errors[k] : undefined);

  const title = mode.kind === 'create' ? 'Add component' : mode.kind === 'edit' ? 'Edit component' : current?.partNumber ?? '';

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-chrome/30" onKeyDown={(e) => e.key === 'Escape' && onClose()}>
      <button type="button" className="hidden flex-1 cursor-default sm:block" aria-label="Close panel" onClick={onClose} />
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby="panel-title" className="flex h-full w-full flex-col border-l border-border bg-card shadow-2xl sm:w-[480px]">
        <header className="flex items-start justify-between gap-300 border-b border-border px-500 py-400">
          <div className="min-w-0">
            <div className="text-100 font-semibold uppercase tracking-wide text-primary">
              {mode.kind === 'create' ? 'New record' : `ComponentID ${current?.componentId}`}
            </div>
            <h2 id="panel-title" className="truncate text-500 font-semibold">{title}</h2>
          </div>
          <button type="button" onClick={onClose} className="rounded-md p-100 text-muted-foreground hover:bg-hover" aria-label="Close">
            <X className="icon-size-300" />
          </button>
        </header>

        {mode.kind === 'view' && current ? (
          <>
            <div className="flex-1 overflow-y-auto px-500 py-300">
              <p className="text-300">{current.description || '—'}</p>
              <div className="mt-300 flex flex-wrap gap-200">
                <RiskBadge level={current.riskLevel} />
                <StatusBadge status={current.status} />
                {riskReasons(current).length ? (
                  <span className="rounded-sm bg-secondary px-200 py-[2px] text-100 font-semibold">
                    {priorityBand(priorityScore(current))} · score {priorityScore(current)}
                  </span>
                ) : null}
              </div>
              <dl className="mt-300 grid grid-cols-2 gap-x-400 divide-y divide-border sm:divide-y-0">
                <Fact label="Category">{current.category || '—'}</Fact>
                <Fact label="Country">{current.country || '—'}</Fact>
                <Fact label="Manufacturer">{current.manufacturer || '—'}</Fact>
                <Fact label="Distributor">{current.distributor || '—'}</Fact>
                <Fact label="Lead time">{dash(current.leadTimeDays, (n) => `${n} days`)}</Fact>
                <Fact label="Unit price">{dash(current.unitPrice, (n) => fmt.money.format(n))}</Fact>
                <Fact label="Stock">{dash(current.stockQty, (n) => fmt.int.format(n))}</Fact>
                <Fact label="Demand">{dash(current.demandQty, (n) => fmt.int.format(n))}</Fact>
                <Fact label="Shortage">
                  <span className={shortageQty(current) ? 'font-semibold text-crit' : ''}>{fmt.int.format(shortageQty(current))}</span>
                </Fact>
                <Fact label="Inventory value">{fmt.money0.format(inventoryValue(current))}</Fact>
              </dl>
              {riskReasons(current).length ? (
                <div className="mt-300 border-l-2 border-primary bg-secondary p-300 text-200">
                  <div className="font-semibold">Flagged for</div>
                  <ul className="mt-100 list-inside list-disc text-muted-foreground">
                    {riskReasons(current).map((r) => <li key={r}>{REASON_LABEL[r]}</li>)}
                  </ul>
                </div>
              ) : null}
            </div>
            <footer className="flex justify-end gap-200 border-t border-border px-500 py-300">
              <Button onClick={onClose}>Close</Button>
              <Button variant="primary" onClick={() => onEdit(current)}>
                <Pencil className="icon-size-100" /> Edit
              </Button>
            </footer>
          </>
        ) : (
          <form
            className="flex min-h-0 flex-1 flex-col"
            noValidate
            onSubmit={async (e) => {
              e.preventDefault();
              setTouched(true);
              if (!valid || saving) return;
              const ok = await onSave(fromForm(form), current?.componentId);
              if (ok) onClose();
            }}
          >
            <div className="grid flex-1 grid-cols-2 content-start gap-300 overflow-y-auto px-500 py-400">
              <Field label="ComponentID" className="col-span-2 sm:col-span-1">
                <input className={cn(fieldCls, 'bg-muted text-muted-foreground')} value={current ? String(current.componentId) : 'Assigned on save'} readOnly aria-readonly="true" />
              </Field>
              <Field label="Part number" error={err('partNumber')} className="col-span-2 sm:col-span-1">
                <input className={cn(fieldCls, 'font-monospace')} value={form.partNumber} onChange={set('partNumber')} maxLength={100} aria-invalid={!!err('partNumber')} />
              </Field>
              <Field label="Description" error={err('description')} className="col-span-2">
                <textarea className={cn(fieldCls, 'min-h-[64px] resize-y')} value={form.description} onChange={set('description')} maxLength={300} aria-invalid={!!err('description')} />
              </Field>
              <Field label="Category" error={err('category')}>
                <input className={fieldCls} value={form.category} onChange={set('category')} list="gv-categories" maxLength={100} aria-invalid={!!err('category')} />
              </Field>
              <Field label="Country" error={err('country')}>
                <input className={fieldCls} value={form.country} onChange={set('country')} list="gv-countries" maxLength={80} aria-invalid={!!err('country')} />
              </Field>
              <Field label="Manufacturer" error={err('manufacturer')}>
                <input className={fieldCls} value={form.manufacturer} onChange={set('manufacturer')} list="gv-manufacturers" maxLength={120} aria-invalid={!!err('manufacturer')} />
              </Field>
              <Field label="Distributor" error={err('distributor')}>
                <input className={fieldCls} value={form.distributor} onChange={set('distributor')} list="gv-distributors" maxLength={100} aria-invalid={!!err('distributor')} />
              </Field>
              <Field label="Lead time (days)" error={err('leadTimeDays')}>
                <input className={fieldCls} value={form.leadTimeDays} onChange={set('leadTimeDays')} inputMode="numeric" aria-invalid={!!err('leadTimeDays')} />
              </Field>
              <Field label="Unit price (USD)" error={err('unitPrice')}>
                <input className={fieldCls} value={form.unitPrice} onChange={set('unitPrice')} inputMode="decimal" aria-invalid={!!err('unitPrice')} />
              </Field>
              <Field label="Stock quantity" error={err('stockQty')}>
                <input className={fieldCls} value={form.stockQty} onChange={set('stockQty')} inputMode="numeric" aria-invalid={!!err('stockQty')} />
              </Field>
              <Field label="Demand quantity" error={err('demandQty')}>
                <input className={fieldCls} value={form.demandQty} onChange={set('demandQty')} inputMode="numeric" aria-invalid={!!err('demandQty')} />
              </Field>
              <Field label="Risk level" error={err('riskLevel')}>
                <select className={fieldCls} value={form.riskLevel} onChange={set('riskLevel')} aria-invalid={!!err('riskLevel')}>
                  <option value="">Select…</option>
                  {RISK_ORDER.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </Field>
              <Field label="Status" error={err('status')}>
                <select className={fieldCls} value={form.status} onChange={set('status')} aria-invalid={!!err('status')}>
                  <option value="">Select…</option>
                  {statuses.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </Field>
              <datalist id="gv-categories">{uniqueSorted(items, (c) => c.category).map((v) => <option key={v} value={v} />)}</datalist>
              <datalist id="gv-countries">{uniqueSorted(items, (c) => c.country).map((v) => <option key={v} value={v} />)}</datalist>
              <datalist id="gv-manufacturers">{uniqueSorted(items, (c) => c.manufacturer).map((v) => <option key={v} value={v} />)}</datalist>
              <datalist id="gv-distributors">{uniqueSorted(items, (c) => c.distributor).map((v) => <option key={v} value={v} />)}</datalist>
            </div>
            <footer className="flex items-center justify-between gap-200 border-t border-border px-500 py-300">
              <span className="text-100 text-muted-foreground">{touched && !valid ? 'Fix the highlighted fields.' : 'Saved directly to dbo.Components.'}</span>
              <div className="flex gap-200">
                <Button onClick={onClose} disabled={saving}>Cancel</Button>
                <Button type="submit" variant="primary" disabled={saving}>
                  {saving ? 'Saving…' : mode.kind === 'create' ? 'Create component' : 'Save changes'}
                </Button>
              </div>
            </footer>
          </form>
        )}
      </div>
    </div>
  );
}

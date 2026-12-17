import { useMemo, useState } from 'react';
import { ChevronDown, Minus, Moon, Plus, Search, Sun, Trash2, X } from 'lucide-react';

import { useCrud } from '@/components/useCrud';
import {
  ConfirmDelete,
  EmptyState,
  ErrorState,
  LoadingState,
} from '@/components/states';
import { useTheme } from '@/hooks/theme.context';
import { cn } from '@/lib/utils';
import {
  RISK_LABEL,
  RISK_LEVELS,
  STATUSES,
  STATUS_LABEL,
  componentsApi,
  isBelowReorder,
  stockValue,
  type ComponentInput,
  type ComponentRow,
} from '@/services/components.service';

const qty = new Intl.NumberFormat('fr-FR');
const money = new Intl.NumberFormat('fr-FR', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});
const unitPrice = new Intl.NumberFormat('fr-FR', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 4,
});

const STATUS_TONE: Record<string, string> = {
  Available: 'bg-ok-soft text-ok',
  'On Order': 'bg-info-soft text-info',
  Delayed: 'bg-signal-soft text-signal',
  'End of Life': 'bg-muted text-muted-foreground',
};

/** Pas d'ajustement du stock, proportionné au seuil de réappro. */
function stepFor(c: ComponentRow) {
  if (c.reorderPoint >= 5000) return 1000;
  if (c.reorderPoint >= 500) return 100;
  if (c.reorderPoint >= 100) return 10;
  return 1;
}

/** Jauge : le trait vertical marque le seuil, à mi-hauteur de l'échelle. */
function StockMeter({ c }: { c: ComponentRow }) {
  const scale = Math.max(c.reorderPoint * 2, 1);
  const ratio = Math.min(c.stockQty / scale, 1);
  const low = isBelowReorder(c);
  return (
    <div className="relative h-100 w-full overflow-hidden rounded-sm bg-muted" aria-hidden="true">
      <div
        className={cn('h-full transition-[width] duration-300', low ? 'bg-signal' : 'bg-foreground/70')}
        style={{ width: `${ratio * 100}%` }}
      />
      {c.reorderPoint > 0 ? (
        <div className="absolute inset-y-0 left-1/2 w-px bg-foreground/40" />
      ) : null}
    </div>
  );
}

function StockControl({ c, onChange }: {
  c: ComponentRow;
  onChange(next: number): void;
}) {
  const step = stepFor(c);
  const busy = c.id.startsWith('pending-');
  const btn =
    'flex size-[36px] items-center justify-center rounded-lg border border-border bg-card text-foreground hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-40';
  return (
    <div className="flex items-center gap-200">
      <button
        type="button"
        className={btn}
        disabled={busy || c.stockQty === 0}
        onClick={() => onChange(Math.max(0, c.stockQty - step))}
        aria-label={`Retirer ${step} de ${c.partNumber}`}
      >
        <Minus className="icon-size-200" />
      </button>
      <div className="w-[112px]">
        <div className="flex items-baseline justify-between gap-100">
          <span
            className={cn(
              'font-numeric text-400 tabular-nums',
              isBelowReorder(c) && 'text-signal'
            )}
          >
            {qty.format(c.stockQty)}
          </span>
          <span className="font-numeric text-100 text-muted-foreground">±{qty.format(step)}</span>
        </div>
        <StockMeter c={c} />
        <div className="mt-100 text-100 text-muted-foreground">
          seuil {qty.format(c.reorderPoint)}
        </div>
      </div>
      <button
        type="button"
        className={btn}
        disabled={busy}
        onClick={() => onChange(c.stockQty + step)}
        aria-label={`Ajouter ${step} à ${c.partNumber}`}
      >
        <Plus className="icon-size-200" />
      </button>
    </div>
  );
}

function StatusSelect({ c, onChange }: {
  c: ComponentRow;
  onChange(next: string): void;
}) {
  return (
    <label className="relative inline-flex">
      <span className="sr-only">Statut de {c.partNumber}</span>
      <select
        value={c.status}
        disabled={c.id.startsWith('pending-')}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          'cursor-pointer appearance-none rounded-full py-100 pl-300 pr-700 text-200 font-medium outline-none focus-visible:outline-2 focus-visible:outline-ring',
          STATUS_TONE[c.status] ?? 'bg-muted text-foreground'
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
          'pointer-events-none absolute right-200 top-1/2 icon-size-100 -translate-y-1/2',
          (STATUS_TONE[c.status] ?? '').split(' ').find((t) => t.startsWith('text-'))
        )}
      />
    </label>
  );
}

function Row({ c, onStock, onStatus, onDelete }: {
  c: ComponentRow;
  onStock(n: number): void;
  onStatus(s: string): void;
  onDelete(): void;
}) {
  return (
    <div
      className={cn(
        'grid grid-cols-[1fr_auto] items-center gap-x-400 gap-y-300 px-400 py-300 md:grid-cols-[minmax(0,1fr)_120px_auto_auto]',
        c.id.startsWith('pending-') && 'opacity-50'
      )}
    >
      <div className="min-w-0">
        <div className="font-monospace text-200 text-muted-foreground">{c.partNumber}</div>
        <div className="text-300 font-medium md:truncate">{c.componentName}</div>
        <div className="text-200 text-muted-foreground md:truncate">
          {c.manufacturer} · {c.supplier} · {unitPrice.format(c.priceUSD)} · {c.leadTimeDays} j
        </div>
      </div>
      <div className="justify-self-end md:justify-self-start">
        <StatusSelect c={c} onChange={onStatus} />
      </div>
      <div className="col-span-2 md:col-span-1">
        <StockControl c={c} onChange={onStock} />
      </div>
      <button
        type="button"
        onClick={onDelete}
        disabled={c.id.startsWith('pending-')}
        className="hidden size-[36px] items-center justify-center rounded-lg text-muted-foreground hover:bg-accent hover:text-destructive disabled:opacity-40 md:flex"
        aria-label={`Supprimer ${c.partNumber}`}
      >
        <Trash2 className="icon-size-200" />
      </button>
      <button
        type="button"
        onClick={onDelete}
        disabled={c.id.startsWith('pending-')}
        className="col-span-2 -mt-200 justify-self-start text-200 text-muted-foreground underline-offset-2 hover:underline md:hidden"
      >
        Supprimer
      </button>
    </div>
  );
}

const BLANK: ComponentInput = {
  partNumber: '',
  componentName: '',
  category: '',
  manufacturer: '',
  supplier: '',
  country: '',
  leadTimeDays: 0,
  priceUSD: 0,
  stockQty: 0,
  reorderPoint: 0,
  riskLevel: 'Low',
  status: 'Available',
};

function AddDialog({ categories, pending, onCancel, onSave }: {
  categories: string[];
  pending: boolean;
  onCancel(): void;
  onSave(v: ComponentInput): void;
}) {
  const [f, setF] = useState<Record<keyof ComponentInput, string>>(
    Object.fromEntries(
      Object.entries(BLANK).map(([k, v]) => [k, k === 'riskLevel' || k === 'status' ? String(v) : ''])
    ) as Record<keyof ComponentInput, string>
  );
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

  const input =
    'w-full rounded-lg border border-input bg-background px-300 py-200 text-400 outline-none focus:border-ring';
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
        className="max-h-[92dvh] w-full overflow-y-auto rounded-t-xl border border-border bg-card p-500 sm:max-w-[560px] sm:rounded-xl"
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
        <div className="mb-400 flex items-center justify-between">
          <h2 id="add-title" className="font-heading text-500 font-semibold">
            Nouvelle référence
          </h2>
          <button type="button" onClick={onCancel} className="rounded-lg p-200 hover:bg-accent" aria-label="Fermer">
            <X className="icon-size-300" />
          </button>
        </div>
        <div className="grid grid-cols-2 gap-300">
          <label className="col-span-2 sm:col-span-1">
            <span className={label}>Référence</span>
            <input className={cn(input, 'font-monospace')} value={f.partNumber} onChange={set('partNumber')} maxLength={50} autoFocus />
          </label>
          <label className="col-span-2 sm:col-span-1">
            <span className={label}>Catégorie</span>
            <input className={input} value={f.category} onChange={set('category')} maxLength={50} list="categories" />
            <datalist id="categories">
              {categories.map((c) => <option key={c} value={c} />)}
            </datalist>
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
            <input className={input} value={f.supplier} onChange={set('supplier')} maxLength={100} />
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
        </div>
        <div className="mt-500 flex justify-end gap-200">
          <button type="button" onClick={onCancel} className="rounded-lg px-400 py-200 text-300 hover:bg-accent">
            Annuler
          </button>
          <button
            type="submit"
            disabled={!valid || pending}
            className="rounded-lg bg-primary px-400 py-200 text-300 font-medium text-primary-foreground disabled:opacity-40"
          >
            Enregistrer
          </button>
        </div>
      </form>
    </div>
  );
}

export function ComponentsApp() {
  const crud = useCrud<ComponentRow>(componentsApi);
  const { isDark, toggleTheme } = useTheme();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [lowOnly, setLowOnly] = useState(false);
  const [adding, setAdding] = useState(false);
  const [confirming, setConfirming] = useState<string | null>(null);

  const items = crud.items;
  const categories = useMemo(
    () => [...new Set(items.map((i) => i.category).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'fr')),
    [items]
  );
  const totals = useMemo(
    () => ({
      value: items.reduce((s, i) => s + stockValue(i), 0),
      low: items.filter(isBelowReorder).length,
      delayed: items.filter((i) => i.status === 'Delayed').length,
    }),
    [items]
  );
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter(
      (i) =>
        (!category || i.category === category) &&
        (!lowOnly || isBelowReorder(i)) &&
        (!q ||
          [i.partNumber, i.componentName, i.manufacturer, i.supplier].some((v) =>
            v.toLowerCase().includes(q)
          ))
    );
  }, [items, query, category, lowOnly]);

  const control =
    'rounded-lg border border-input bg-card px-300 py-200 text-300 outline-none focus:border-ring';

  return (
    <div className="min-h-full">
      <div className="mx-auto max-w-[1040px] px-400 pb-800 pt-600 sm:px-600">
        <header className="flex items-start justify-between gap-400">
          <div>
            <div className="font-monospace text-200 uppercase tracking-wide text-muted-foreground">
              Magasin · dbo.Components
            </div>
            <h1 className="font-heading text-hero-700 font-semibold leading-hero-700">Composants</h1>
          </div>
          <div className="flex items-center gap-200 pt-100">
            <span className="hidden text-200 text-muted-foreground sm:inline" aria-live="polite">
              {crud.pending ? 'Enregistrement…' : crud.status === 'ready' ? 'Synchronisé' : ''}
            </span>
            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-lg p-200 text-muted-foreground hover:bg-accent"
              aria-label={isDark ? 'Thème clair' : 'Thème sombre'}
            >
              {isDark ? <Sun className="icon-size-200" /> : <Moon className="icon-size-200" />}
            </button>
            <button
              type="button"
              onClick={() => setAdding(true)}
              className="inline-flex items-center gap-100 rounded-lg bg-primary px-300 py-200 text-300 font-medium text-primary-foreground"
            >
              <Plus className="icon-size-200" />
              Ajouter
            </button>
          </div>
        </header>

        <dl className="mt-500 grid grid-cols-3 border-y border-border">
          {[
            ['Références', qty.format(items.length), ''],
            ['Valeur du stock', money.format(totals.value), ''],
            ['Sous le seuil', String(totals.low), totals.low ? 'text-signal' : ''],
          ].map(([label, value, tone], i) => (
            <div key={label} className={cn('min-w-0 py-300', i > 0 && 'border-l border-border pl-300 sm:pl-400')}>
              <dt className="text-200 text-muted-foreground">{label}</dt>
              <dd className={cn('whitespace-nowrap font-numeric text-[length:var(--text-400)] tabular-nums sm:text-[length:var(--text-500)]', tone)}>
                {crud.status === 'loading' ? '—' : value}
              </dd>
            </div>
          ))}
        </dl>

        <div className="mt-500 flex flex-col gap-200 sm:flex-row sm:items-center">
          <label className="relative flex-1">
            <span className="sr-only">Rechercher</span>
            <Search className="pointer-events-none absolute left-300 top-1/2 icon-size-200 -translate-y-1/2 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Référence, désignation, fabricant…"
              className={cn(control, 'w-full pl-800 text-400 sm:text-300')}
            />
          </label>
          <div className="flex gap-200">
            <label className="flex-1 sm:flex-none">
              <span className="sr-only">Catégorie</span>
              <select className={cn(control, 'w-full')} value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="">Toutes catégories</option>
                {categories.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </label>
            <button
              type="button"
              aria-pressed={lowOnly}
              onClick={() => setLowOnly(!lowOnly)}
              className={cn(
                'whitespace-nowrap rounded-lg border px-300 py-200 text-300',
                lowOnly ? 'border-signal bg-signal-soft text-signal' : 'border-input bg-card'
              )}
            >
              Sous le seuil
            </button>
          </div>
        </div>

        <div className="mt-400">
          {crud.error && crud.status !== 'error' ? (
            <div className="mb-300">
              <ErrorState message={crud.error} onRetry={crud.clearError} />
            </div>
          ) : null}
          {confirming ? (
            <div className="mb-300">
              <ConfirmDelete
                label={items.find((i) => i.id === confirming)?.partNumber ?? ''}
                pending={crud.pending}
                onCancel={() => setConfirming(null)}
                onConfirm={() => {
                  void crud.remove(confirming);
                  setConfirming(null);
                }}
              />
            </div>
          ) : null}

          {crud.status === 'loading' ? (
            <LoadingState rows={6} />
          ) : crud.status === 'error' ? (
            <ErrorState message={crud.error ?? 'Impossible de lire la base.'} onRetry={crud.refresh} />
          ) : items.length === 0 ? (
            <EmptyState title="Aucun composant" hint="La table est vide. Ajoute une première référence." />
          ) : visible.length === 0 ? (
            <EmptyState title="Aucun résultat" hint="Modifie la recherche ou les filtres." />
          ) : (
            <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
              {visible.map((c) => (
                <Row
                  key={c.id}
                  c={c}
                  onStock={(n) => void crud.update(c.id, { stockQty: n })}
                  onStatus={(s) => void crud.update(c.id, { status: s })}
                  onDelete={() => setConfirming(c.id)}
                />
              ))}
            </div>
          )}
          {crud.status === 'ready' && items.length > 0 ? (
            <p className="mt-300 text-200 text-muted-foreground">
              {visible.length} / {items.length} références · {totals.delayed} en retard · chaque modification est
              écrite directement dans la SQL database.
            </p>
          ) : null}
        </div>
      </div>

      {adding ? (
        <AddDialog
          categories={categories}
          pending={crud.pending}
          onCancel={() => setAdding(false)}
          onSave={(v) => {
            void crud.create(v);
            setAdding(false);
          }}
        />
      ) : null}
    </div>
  );
}

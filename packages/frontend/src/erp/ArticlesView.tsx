import { useMemo, useState } from 'react';
import { Search, Trash2 } from 'lucide-react';

import { cn } from '@/lib/utils';
import {
  RISK_LABEL,
  isBelowReorder,
  type ComponentRow,
} from '@/services/components.service';
import type { ArticleFilter } from './HomeView';
import { StatusSelect, StockControl } from './parts';
import { isPending, unitPrice } from './format';

const FILTERS: [ArticleFilter, string][] = [
  ['', 'Tous les articles'],
  ['low', 'Sous le seuil'],
  ['delayed', 'En retard'],
  ['onorder', 'Commandés'],
  ['critical', 'Risque critique'],
  ['eol', 'Fin de vie'],
];

function matches(c: ComponentRow, f: ArticleFilter) {
  switch (f) {
    case 'low': return isBelowReorder(c);
    case 'delayed': return c.status === 'Delayed';
    case 'onorder': return c.status === 'On Order';
    case 'critical': return c.riskLevel === 'Critical';
    case 'eol': return c.status === 'End of Life';
    default: return true;
  }
}

const RISK_TONE: Record<string, string> = {
  Low: 'text-muted-foreground',
  Medium: 'text-foreground',
  High: 'text-warn font-medium',
  Critical: 'text-crit font-semibold',
};

export interface ArticleActions {
  setStock(c: ComponentRow, n: number): void;
  setStatus(c: ComponentRow, s: string): void;
  remove(c: ComponentRow): void;
}

export function ArticlesView({ items, filter, onFilter, actions }: {
  items: ComponentRow[];
  filter: ArticleFilter;
  onFilter(f: ArticleFilter): void;
  actions: ArticleActions;
}) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const categories = useMemo(
    () => [...new Set(items.map((i) => i.category))].sort((a, b) => a.localeCompare(b, 'fr')),
    [items]
  );
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter(
      (c) =>
        matches(c, filter) &&
        (!category || c.category === category) &&
        (!q || [c.partNumber, c.componentName, c.manufacturer, c.supplier].some((v) => v.toLowerCase().includes(q)))
    );
  }, [items, filter, category, query]);

  const control = 'rounded-md border border-input bg-card px-200 py-100 text-400 outline-none focus:border-ring sm:text-300';

  return (
    <section className="rounded-lg border border-border bg-card">
      <div className="flex flex-col gap-200 border-b border-border p-300 md:flex-row md:items-center">
        <label className="relative flex-1">
          <span className="sr-only">Rechercher un article</span>
          <Search className="pointer-events-none absolute left-200 top-1/2 icon-size-200 -translate-y-1/2 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Référence, désignation, fabricant, distributeur"
            className={cn(control, 'w-full pl-700')}
          />
        </label>
        <div className="flex gap-200">
          <label className="flex-1">
            <span className="sr-only">Vue</span>
            <select className={cn(control, 'w-full')} value={filter} onChange={(e) => onFilter(e.target.value as ArticleFilter)}>
              {FILTERS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
          <label className="flex-1">
            <span className="sr-only">Catégorie</span>
            <select className={cn(control, 'w-full')} value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">Toutes catégories</option>
              {categories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
        </div>
      </div>

      {visible.length === 0 ? (
        <p className="p-600 text-center text-300 text-muted-foreground">Aucun article pour ces critères.</p>
      ) : (
        <>
          {/* Tableau (écran large) */}
          <div className="hidden overflow-x-auto lg:block">
            <table className="w-full text-200">
              <thead className="bg-muted text-left text-muted-foreground">
                <tr>
                  <th className="px-300 py-200 font-medium">Article</th>
                  <th className="px-200 py-200 font-medium">Catégorie</th>
                  <th className="px-200 py-200 font-medium">Fabricant / distributeur</th>
                  <th className="px-200 py-200 text-right font-medium">Prix unit.</th>
                  <th className="px-200 py-200 text-right font-medium">Délai</th>
                  <th className="px-200 py-200 font-medium">Risque</th>
                  <th className="px-200 py-200 font-medium">Stock</th>
                  <th className="px-200 py-200 font-medium">Statut</th>
                  <th className="px-200 py-200" />
                </tr>
              </thead>
              <tbody>
                {visible.map((c) => (
                  <tr key={c.id} className={cn('border-t border-border hover:bg-hover', isPending(c) && 'opacity-50')}>
                    <td className="px-300 py-200">
                      <div className="font-monospace">{c.partNumber}</div>
                      <div className="max-w-[280px] truncate text-muted-foreground">{c.componentName}</div>
                    </td>
                    <td className="px-200 py-200">{c.category}</td>
                    <td className="px-200 py-200">
                      <div>{c.manufacturer}</div>
                      <div className="text-muted-foreground">{c.supplier}</div>
                    </td>
                    <td className="px-200 py-200 text-right font-numeric tabular-nums">{unitPrice.format(c.priceUSD)}</td>
                    <td className="px-200 py-200 text-right font-numeric tabular-nums">{c.leadTimeDays} j</td>
                    <td className={cn('px-200 py-200', RISK_TONE[c.riskLevel])}>{RISK_LABEL[c.riskLevel] ?? c.riskLevel}</td>
                    <td className="px-200 py-200">
                      <StockControl c={c} onChange={(n) => actions.setStock(c, n)} />
                      <div className="mt-100 text-100 text-muted-foreground">seuil {c.reorderPoint}</div>
                    </td>
                    <td className="px-200 py-200">
                      <StatusSelect c={c} onChange={(s) => actions.setStatus(c, s)} />
                    </td>
                    <td className="px-200 py-200">
                      <button
                        type="button"
                        disabled={isPending(c)}
                        onClick={() => actions.remove(c)}
                        className="rounded-md p-100 text-muted-foreground hover:bg-accent hover:text-destructive disabled:opacity-40"
                        aria-label={`Supprimer ${c.partNumber}`}
                      >
                        <Trash2 className="icon-size-200" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Liste (mobile et tablette) */}
          <ul className="divide-y divide-border lg:hidden">
            {visible.map((c) => (
              <li key={c.id} className={cn('space-y-200 p-300', isPending(c) && 'opacity-50')}>
                <div className="flex items-start justify-between gap-200">
                  <div className="min-w-0">
                    <div className="font-monospace text-200 text-muted-foreground">{c.partNumber}</div>
                    <div className="text-300 font-medium">{c.componentName}</div>
                    <div className="text-200 text-muted-foreground">
                      {c.manufacturer} · {c.supplier} · {unitPrice.format(c.priceUSD)} · {c.leadTimeDays} j ·{' '}
                      <span className={RISK_TONE[c.riskLevel]}>risque {(RISK_LABEL[c.riskLevel] ?? c.riskLevel).toLowerCase()}</span>
                    </div>
                  </div>
                  <StatusSelect c={c} onChange={(s) => actions.setStatus(c, s)} />
                </div>
                <div className="flex items-center justify-between gap-200">
                  <div>
                    <StockControl c={c} onChange={(n) => actions.setStock(c, n)} />
                    <div className="mt-100 text-100 text-muted-foreground">seuil {c.reorderPoint}</div>
                  </div>
                  <button
                    type="button"
                    disabled={isPending(c)}
                    onClick={() => actions.remove(c)}
                    className="rounded-md p-200 text-muted-foreground hover:bg-accent hover:text-destructive disabled:opacity-40"
                    aria-label={`Supprimer ${c.partNumber}`}
                  >
                    <Trash2 className="icon-size-200" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
      <div className="border-t border-border px-300 py-200 text-200 text-muted-foreground">
        {visible.length} / {items.length} articles · chaque modification est écrite dans dbo.Components
      </div>
    </section>
  );
}

import { useMemo, useState } from 'react';
import { Boxes, Moon, Plus, Sun } from 'lucide-react';

import { useCrud } from '@/components/useCrud';
import { ConfirmDelete, ErrorState, LoadingState } from '@/components/states';
import { useTheme } from '@/hooks/theme.context';
import { cn } from '@/lib/utils';
import {
  componentsApi,
  isBelowReorder,
  stockValue,
  type ComponentRow,
} from '@/services/components.service';
import { ArticlesView } from './erp/ArticlesView';
import { HomeView, type ArticleFilter } from './erp/HomeView';
import { AddDialog } from './erp/parts';
import { money, qty, suggestedQty } from './erp/format';

type Tab = 'home' | 'articles';

export function ComponentsApp() {
  const crud = useCrud<ComponentRow>(componentsApi);
  const { isDark, toggleTheme } = useTheme();
  const [tab, setTab] = useState<Tab>('home');
  const [filter, setFilter] = useState<ArticleFilter>('');
  const [adding, setAdding] = useState(false);
  const [confirming, setConfirming] = useState<ComponentRow | null>(null);

  const items = crud.items as ComponentRow[];
  const totals = useMemo(
    () => ({
      value: items.reduce((s, c) => s + stockValue(c), 0),
      low: items.filter(isBelowReorder).length,
    }),
    [items]
  );
  const categories = useMemo(() => [...new Set(items.map((c) => c.category))].sort(), [items]);
  const suppliers = useMemo(() => [...new Set(items.map((c) => c.supplier))].sort(), [items]);

  const open = (f: ArticleFilter) => {
    setFilter(f);
    setTab('articles');
    window.scrollTo({ top: 0 });
  };

  const tabs: [Tab, string][] = [
    ['home', 'Accueil'],
    ['articles', 'Articles'],
  ];

  return (
    <div className="min-h-full bg-background">
      <nav className="bg-chrome text-chrome-foreground">
        <div className="mx-auto flex max-w-[1400px] items-center gap-400 px-300 sm:px-500">
          <div className="flex items-center gap-200 py-300">
            <span className="flex size-[26px] items-center justify-center rounded-sm bg-chrome-active">
              <Boxes className="icon-size-200" />
            </span>
            <span className="hidden text-300 font-semibold tracking-wide sm:inline">Magasin composants</span>
          </div>
          <div className="flex self-stretch">
            {tabs.map(([t, label]) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                aria-current={tab === t ? 'page' : undefined}
                className={cn(
                  'border-b-2 px-300 text-300 font-medium',
                  tab === t ? 'border-chrome-foreground bg-chrome-active' : 'border-transparent opacity-80 hover:opacity-100'
                )}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="ml-auto flex items-center gap-200">
            <span className="hidden text-200 opacity-80 md:inline" aria-live="polite">
              {crud.pending ? 'Enregistrement…' : crud.status === 'ready' ? 'Synchronisé avec dbo.Components' : ''}
            </span>
            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-md p-200 opacity-80 hover:bg-chrome-active hover:opacity-100"
              aria-label={isDark ? 'Thème clair' : 'Thème sombre'}
            >
              {isDark ? <Sun className="icon-size-200" /> : <Moon className="icon-size-200" />}
            </button>
          </div>
        </div>
      </nav>

      <main className="mx-auto max-w-[1400px] px-300 pb-800 pt-400 sm:px-500">
        <div className="mb-300 flex flex-wrap items-end justify-between gap-300">
          <div>
            <h1 className="text-500 font-semibold">{tab === 'home' ? 'Accueil' : 'Articles'}</h1>
            {crud.status === 'ready' ? (
              <p className="text-200 text-muted-foreground">
                {qty.format(items.length)} références · stock valorisé {money.format(totals.value)} ·{' '}
                <span className={totals.low ? 'text-crit' : ''}>{totals.low} sous le seuil</span>
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="inline-flex items-center gap-100 rounded-md bg-primary px-300 py-200 text-300 font-medium text-primary-foreground"
          >
            <Plus className="icon-size-200" />
            Nouvelle référence
          </button>
        </div>

        {crud.error && crud.status !== 'error' ? (
          <div className="mb-300">
            <ErrorState message={crud.error} onRetry={crud.clearError} />
          </div>
        ) : null}
        {confirming ? (
          <div className="mb-300">
            <ConfirmDelete
              label={confirming.partNumber}
              pending={crud.pending}
              onCancel={() => setConfirming(null)}
              onConfirm={() => {
                void crud.remove(confirming.id);
                setConfirming(null);
              }}
            />
          </div>
        ) : null}

        {crud.status === 'loading' ? (
          <LoadingState rows={6} />
        ) : crud.status === 'error' ? (
          <ErrorState message={crud.error ?? 'Impossible de lire la base.'} onRetry={crud.refresh} />
        ) : tab === 'home' ? (
          <HomeView
            items={items}
            actions={{
              order: (c) => void crud.update(c.id, { status: 'On Order' }),
              receive: (c) =>
                void crud.update(c.id, { stockQty: c.stockQty + suggestedQty(c), status: 'Available' }),
              add: () => setAdding(true),
              open,
            }}
          />
        ) : (
          <ArticlesView
            items={items}
            filter={filter}
            onFilter={setFilter}
            actions={{
              setStock: (c, n) => void crud.update(c.id, { stockQty: n }),
              setStatus: (c, s) => void crud.update(c.id, { status: s }),
              remove: (c) => setConfirming(c),
            }}
          />
        )}
      </main>

      {adding ? (
        <AddDialog
          categories={categories}
          suppliers={suppliers}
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

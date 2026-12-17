import { useMemo, useState } from 'react';
import { AlertTriangle, ChevronRight, PackagePlus, PackageSearch, Timer, Truck } from 'lucide-react';

import { cn } from '@/lib/utils';
import {
  isBelowReorder,
  stockValue,
  type ComponentRow,
} from '@/services/components.service';
import { Bars, Portlet } from './parts';
import { coverage, isPending, money, money2, qty, suggestedQty } from './format';

export type ArticleFilter = '' | 'low' | 'delayed' | 'onorder' | 'critical' | 'eol';

export interface HomeActions {
  order(c: ComponentRow): void;
  receive(c: ComponentRow): void;
  add(): void;
  open(filter: ArticleFilter): void;
}

function sumBy(items: ComponentRow[], key: (c: ComponentRow) => string, value: (c: ComponentRow) => number) {
  const map = new Map<string, number>();
  for (const c of items) map.set(key(c), (map.get(key(c)) ?? 0) + value(c));
  return [...map.entries()].map(([label, v]) => ({ label, value: v })).sort((a, b) => b.value - a.value);
}

function Reminders({ items, open }: { items: ComponentRow[]; open(f: ArticleFilter): void }) {
  const rows: [ArticleFilter, string, number, string][] = [
    ['low', 'Articles sous le seuil', items.filter(isBelowReorder).length, 'border-crit'],
    ['delayed', 'Livraisons en retard', items.filter((c) => c.status === 'Delayed').length, 'border-signal'],
    ['onorder', 'Commandes en cours', items.filter((c) => c.status === 'On Order').length, 'border-info'],
    ['critical', 'Risque fournisseur critique', items.filter((c) => c.riskLevel === 'Critical').length, 'border-warn'],
    ['eol', 'Articles en fin de vie', items.filter((c) => c.status === 'End of Life').length, 'border-muted-foreground'],
  ];
  return (
    <ul className="grid grid-cols-2 gap-300 lg:grid-cols-1">
      {rows.map(([f, label, n, tone]) => (
        <li key={f}>
          <button
            type="button"
            onClick={() => open(f)}
            className={cn('group block w-full border-l-[3px] pl-300 text-left', tone)}
          >
            <span className="block font-numeric text-600 leading-600 tabular-nums">{n}</span>
            <span className="text-200 text-primary group-hover:underline">{label}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function ReorderTable({ items, actions }: { items: ComponentRow[]; actions: HomeActions }) {
  const rows = items
    .filter(isBelowReorder)
    .sort((a, b) => a.stockQty / Math.max(a.reorderPoint, 1) - b.stockQty / Math.max(b.reorderPoint, 1));
  const total = rows.reduce((s, c) => s + suggestedQty(c) * c.priceUSD, 0);

  if (rows.length === 0)
    return <p className="py-400 text-center text-300 text-muted-foreground">Aucun article sous son seuil.</p>;

  const action = (c: ComponentRow, wide = false) =>
    c.status === 'On Order' || c.status === 'Delayed' ? (
      <button
        type="button"
        disabled={isPending(c)}
        onClick={() => actions.receive(c)}
        className={cn('whitespace-nowrap rounded-md border border-primary bg-card px-200 py-100 font-medium text-primary hover:bg-accent disabled:opacity-40', wide && 'py-200')}
      >
        Réceptionner
      </button>
    ) : (
      <button
        type="button"
        disabled={isPending(c)}
        onClick={() => actions.order(c)}
        className={cn('whitespace-nowrap rounded-md bg-primary px-200 py-100 font-medium text-primary-foreground disabled:opacity-40', wide && 'py-200')}
      >
        Commander
      </button>
    );

  return (
    <>
      <ul className="-mx-300 space-y-100 sm:hidden">
        {rows.map((c) => (
          <li
            key={c.id}
            className={cn(
              'flex items-center justify-between gap-200 px-300 py-200 text-200',
              coverage(c) === 'rupture' ? 'bg-crit-soft' : 'bg-warn-soft',
              isPending(c) && 'opacity-50'
            )}
          >
            <div className="min-w-0">
              <div className="font-monospace">{c.partNumber}</div>
              <div className="text-muted-foreground">
                {c.supplier} · stock <span className="font-numeric">{qty.format(c.stockQty)} / {qty.format(c.reorderPoint)}</span>
              </div>
              <div className="text-muted-foreground">
                proposé <span className="font-numeric">{qty.format(suggestedQty(c))}</span> ·{' '}
                <span className="font-numeric">{money2.format(suggestedQty(c) * c.priceUSD)}</span>
              </div>
            </div>
            {action(c, true)}
          </li>
        ))}
        <li className="flex justify-between px-300 pt-200 text-200 font-semibold">
          <span>Total ({rows.length} articles)</span>
          <span className="font-numeric">{money2.format(total)}</span>
        </li>
      </ul>
      <div className="-mx-300 hidden overflow-x-auto sm:block">
        <table className="w-full min-w-[560px] text-200">
          <thead>
            <tr className="border-b border-border text-left text-muted-foreground">
              <th className="px-300 py-100 font-medium">Article</th>
              <th className="px-200 py-100 font-medium">Distributeur</th>
              <th className="px-200 py-100 text-right font-medium">Stock / seuil</th>
              <th className="px-200 py-100 text-right font-medium">Qté proposée</th>
              <th className="px-200 py-100 text-right font-medium">Coût</th>
              <th className="px-300 py-100" />
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => {
              const level = coverage(c);
              const proposed = suggestedQty(c);
              return (
                <tr
                  key={c.id}
                  className={cn(
                    'border-b border-card',
                    level === 'rupture' ? 'bg-crit-soft' : 'bg-warn-soft',
                    isPending(c) && 'opacity-50'
                  )}
                >
                  <td className="px-300 py-100">
                    <div className="font-monospace">{c.partNumber}</div>
                    <div className="max-w-[220px] truncate text-muted-foreground">{c.componentName}</div>
                  </td>
                  <td className="whitespace-nowrap px-200 py-100">{c.supplier}</td>
                  <td className="whitespace-nowrap px-200 py-100 text-right font-numeric tabular-nums">
                    {qty.format(c.stockQty)} / {qty.format(c.reorderPoint)}
                  </td>
                  <td className="px-200 py-100 text-right font-numeric tabular-nums">{qty.format(proposed)}</td>
                  <td className="px-200 py-100 text-right font-numeric tabular-nums">
                    {money2.format(proposed * c.priceUSD)}
                  </td>
                  <td className="px-300 py-100 text-right">{action(c)}</td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="font-semibold">
              <td className="px-300 py-200" colSpan={4}>
                Total ({rows.length} articles)
              </td>
              <td className="px-200 py-200 text-right font-numeric tabular-nums">{money2.format(total)}</td>
              <td />
            </tr>
          </tfoot>
        </table>
      </div>
      <div className="mt-200 flex flex-wrap gap-x-400 gap-y-100 text-100 text-muted-foreground">
        <span className="inline-flex items-center gap-100">
          <span className="inline-block size-[10px] rounded-sm bg-crit-soft ring-1 ring-crit" /> Stock sous la moitié du seuil
        </span>
        <span className="inline-flex items-center gap-100">
          <span className="inline-block size-[10px] rounded-sm bg-warn-soft ring-1 ring-warn" /> Stock sous le seuil
        </span>
        <span>Commander = statut « Commandé » · Réceptionner = stock + quantité proposée</span>
      </div>
    </>
  );
}

function SupplierPivot({ items }: { items: ComponentRow[] }) {
  const groups = useMemo(() => {
    const map = new Map<string, ComponentRow[]>();
    for (const c of items) map.set(c.supplier, [...(map.get(c.supplier) ?? []), c]);
    return [...map.entries()]
      .map(([supplier, list]) => ({
        supplier,
        list: [...list].sort((a, b) => stockValue(b) - stockValue(a)),
        value: list.reduce((s, c) => s + stockValue(c), 0),
        low: list.filter(isBelowReorder).length,
      }))
      .sort((a, b) => b.value - a.value);
  }, [items]);
  const [open, setOpen] = useState<string | null>(null);
  const expanded = open ?? groups[0]?.supplier ?? null;

  return (
    <div className="-mx-300 -mb-300 max-h-[360px] overflow-auto">
      <table className="w-full text-200">
        <thead className="sticky top-0 bg-muted">
          <tr className="text-left text-muted-foreground">
            <th className="px-300 py-100 font-medium">Distributeur / article</th>
            <th className="px-200 py-100 text-right font-medium">Réf. / qté</th>
            <th className="px-200 py-100 text-right font-medium">Sous seuil</th>
            <th className="px-300 py-100 text-right font-medium">Valeur stock</th>
          </tr>
        </thead>
        <tbody>
          {groups.map((g) => {
            const isOpen = expanded === g.supplier;
            return [
              <tr key={g.supplier} className="border-t border-border bg-card font-medium">
                <td className="px-300 py-100">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpen(isOpen ? '' : g.supplier)}
                    className="inline-flex items-center gap-100 hover:text-primary"
                  >
                    <ChevronRight className={cn('icon-size-100 transition-transform', isOpen && 'rotate-90')} />
                    {g.supplier}
                  </button>
                </td>
                <td className="px-200 py-100 text-right font-numeric tabular-nums">{g.list.length}</td>
                <td className={cn('px-200 py-100 text-right font-numeric tabular-nums', g.low > 0 && 'text-crit')}>{g.low}</td>
                <td className="px-300 py-100 text-right font-numeric tabular-nums">{money.format(g.value)}</td>
              </tr>,
              ...(isOpen
                ? g.list.map((c) => (
                    <tr key={c.id} className="bg-secondary text-muted-foreground">
                      <td className="py-100 pl-800 pr-300">
                        <span className="font-monospace text-foreground">{c.partNumber}</span>
                      </td>
                      <td className="px-200 py-100 text-right font-numeric tabular-nums">{qty.format(c.stockQty)} u.</td>
                      <td className="px-200 py-100 text-right">{isBelowReorder(c) ? 'oui' : ''}</td>
                      <td className="px-300 py-100 text-right font-numeric tabular-nums">{money2.format(stockValue(c))}</td>
                    </tr>
                  ))
                : []),
            ];
          })}
        </tbody>
      </table>
    </div>
  );
}

function Tiles({ actions }: { actions: HomeActions }) {
  const tiles = [
    { label: 'Nouvelle référence', icon: PackagePlus, tone: 'bg-info-soft text-info', run: actions.add },
    { label: 'Sous le seuil', icon: PackageSearch, tone: 'bg-crit-soft text-crit', run: () => actions.open('low') },
    { label: 'Commandes en cours', icon: Truck, tone: 'bg-ok-soft text-ok', run: () => actions.open('onorder') },
    { label: 'Retards', icon: AlertTriangle, tone: 'bg-warn-soft text-warn', run: () => actions.open('delayed') },
  ];
  return (
    <div className="grid grid-cols-2 gap-200 sm:grid-cols-4">
      {tiles.map((t) => (
        <button
          key={t.label}
          type="button"
          onClick={t.run}
          className={cn('flex h-[84px] flex-col justify-between rounded-md p-300 text-left hover:brightness-95', t.tone)}
        >
          <t.icon className="icon-size-400" />
          <span className="text-300 font-semibold">{t.label}</span>
        </button>
      ))}
    </div>
  );
}

export function HomeView({ items, actions }: { items: ComponentRow[]; actions: HomeActions }) {
  const byCategory = useMemo(() => sumBy(items, (c) => c.category, stockValue), [items]);
  const leadByCategory = useMemo(() => {
    const map = new Map<string, number[]>();
    for (const c of items) if (c.status !== 'End of Life') map.set(c.category, [...(map.get(c.category) ?? []), c.leadTimeDays]);
    return [...map.entries()]
      .map(([label, l]) => ({ label, value: Math.round(l.reduce((a, b) => a + b, 0) / l.length) }))
      .sort((a, b) => b.value - a.value);
  }, [items]);

  return (
    <div className="grid gap-300 lg:grid-cols-[240px_minmax(0,1fr)_300px]">
      <div className="space-y-300">
        <Portlet title="Rappels">
          <Reminders items={items} open={actions.open} />
        </Portlet>
      </div>

      <div className="min-w-0 space-y-300">
        <Portlet title="Points de commande" action={<span className="text-200 text-muted-foreground">articles sous seuil</span>}>
          <ReorderTable items={items} actions={actions} />
        </Portlet>
        <Portlet title="Actions">
          <Tiles actions={actions} />
        </Portlet>
        <Portlet title="Stock par distributeur">
          <SupplierPivot items={items} />
        </Portlet>
      </div>

      <div className="space-y-300">
        <Portlet title="Valeur du stock par catégorie">
          <Bars data={byCategory} format={(n) => money.format(n)} />
        </Portlet>
        <Portlet title="Valeur du stock par distributeur">
          <Bars data={sumBy(items, (c) => c.supplier, stockValue)} format={(n) => money.format(n)} />
        </Portlet>
        <Portlet title="Délai moyen par catégorie" action={<Timer className="icon-size-200 text-muted-foreground" />}>
          <Bars data={leadByCategory} format={(n) => `${n} j`} />
        </Portlet>
      </div>
    </div>
  );
}

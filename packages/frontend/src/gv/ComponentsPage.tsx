import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Download, Eye, Pencil, Plus, RefreshCw, Search, Trash2, X } from 'lucide-react';

import { cn } from '@/lib/utils';
import type { Component } from '@/services/components.service';
import { RISK_ORDER, dash, downloadCsv, fmt, shortageQty, uniqueSorted } from './domain';
import type { ComponentFilters } from './nav';
import { Button, EmptyNote, Panel, RiskBadge, StatusBadge, fieldCls } from './ui';

type SortKey = keyof Component;
const PAGE_SIZE = 15;
const RISK_RANK: Record<string, number> = { Critical: 4, High: 3, Medium: 2, Low: 1 };

const COLS: { key: SortKey; label: string; num?: boolean; className?: string }[] = [
  { key: 'partNumber', label: 'Part number' },
  { key: 'description', label: 'Description', className: 'min-w-[200px]' },
  { key: 'category', label: 'Category' },
  { key: 'manufacturer', label: 'Manufacturer' },
  { key: 'distributor', label: 'Distributor' },
  { key: 'country', label: 'Country' },
  { key: 'leadTimeDays', label: 'Lead time', num: true },
  { key: 'unitPrice', label: 'Unit price', num: true },
  { key: 'stockQty', label: 'Stock', num: true },
  { key: 'demandQty', label: 'Demand', num: true },
  { key: 'riskLevel', label: 'Risk' },
  { key: 'status', label: 'Status' },
];

function compare(a: Component, b: Component, key: SortKey) {
  if (key === 'riskLevel') return (RISK_RANK[a.riskLevel] ?? 0) - (RISK_RANK[b.riskLevel] ?? 0);
  const x = a[key];
  const y = b[key];
  if (typeof x === 'number' || typeof y === 'number' || x === null || y === null)
    return (x as number | null ?? -Infinity) - (y as number | null ?? -Infinity);
  return String(x).localeCompare(String(y));
}

export function ComponentsPage({ items, initial, refreshing, onRefresh, onAdd, onView, onEdit, onDelete }: {
  items: Component[];
  initial: ComponentFilters;
  refreshing: boolean;
  onRefresh(): void;
  onAdd(): void;
  onView(c: Component): void;
  onEdit(c: Component): void;
  onDelete(c: Component): void;
}) {
  const [f, setF] = useState<ComponentFilters>(initial);
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'componentId', dir: 1 });
  const [page, setPage] = useState(0);

  const options = useMemo(
    () => ({
      category: uniqueSorted(items, (c) => c.category),
      manufacturer: uniqueSorted(items, (c) => c.manufacturer),
      distributor: uniqueSorted(items, (c) => c.distributor),
      country: uniqueSorted(items, (c) => c.country),
      risk: RISK_ORDER.filter((r) => items.some((c) => c.riskLevel === r)) as string[],
      status: uniqueSorted(items, (c) => c.status),
    }),
    [items]
  );

  const filtered = useMemo(() => {
    const q = (f.search ?? '').trim().toLowerCase();
    const rows = items.filter(
      (c) =>
        (!f.category || c.category === f.category) &&
        (!f.manufacturer || c.manufacturer === f.manufacturer) &&
        (!f.distributor || c.distributor === f.distributor) &&
        (!f.country || c.country === f.country) &&
        (!f.risk || c.riskLevel === f.risk) &&
        (!f.status || c.status === f.status) &&
        (!q || [c.partNumber, c.description, c.manufacturer, c.distributor, c.category, c.country].some((v) => v.toLowerCase().includes(q)))
    );
    return rows.sort((a, b) => compare(a, b, sort.key) * sort.dir);
  }, [items, f, sort]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages - 1);
  const slice = filtered.slice(current * PAGE_SIZE, current * PAGE_SIZE + PAGE_SIZE);
  const active = Object.entries(f).filter(([, v]) => v).length;

  const setFilter = (k: keyof ComponentFilters) => (e: { target: { value: string } }) => {
    setF({ ...f, [k]: e.target.value || undefined });
    setPage(0);
  };
  const sortBy = (key: SortKey) => setSort((s) => (s.key === key ? { key, dir: s.dir === 1 ? -1 : 1 } : { key, dir: 1 }));

  const filterSelect = (k: keyof typeof options, label: string) => (
    <label className="min-w-0">
      <span className="sr-only">{label}</span>
      <select className={fieldCls} value={(f[k as keyof ComponentFilters] as string) ?? ''} onChange={setFilter(k as keyof ComponentFilters)}>
        <option value="">{label}: all</option>
        {options[k].map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </label>
  );

  return (
    <Panel flush>
      <div className="space-y-300 border-b border-border p-400">
        <div className="flex flex-col gap-200 md:flex-row md:items-center">
          <label className="relative flex-1">
            <span className="sr-only">Search components</span>
            <Search className="pointer-events-none absolute left-200 top-1/2 icon-size-200 -translate-y-1/2 text-muted-foreground" />
            <input
              className={cn(fieldCls, 'pl-700')}
              placeholder="Search part number, description, supplier…"
              value={f.search ?? ''}
              onChange={setFilter('search')}
            />
          </label>
          <div className="flex flex-wrap gap-200">
            <Button onClick={onRefresh} disabled={refreshing} aria-label="Refresh data">
              <RefreshCw className={cn('icon-size-100', refreshing && 'animate-spin')} /> Refresh
            </Button>
            <Button onClick={() => downloadCsv(filtered, 'ComponentsPOC.csv')} disabled={!filtered.length}>
              <Download className="icon-size-100" /> Export CSV
            </Button>
            <Button variant="primary" onClick={onAdd}>
              <Plus className="icon-size-100" /> Add Component
            </Button>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-200 md:grid-cols-3 xl:grid-cols-6">
          {filterSelect('category', 'Category')}
          {filterSelect('manufacturer', 'Manufacturer')}
          {filterSelect('distributor', 'Distributor')}
          {filterSelect('country', 'Country')}
          {filterSelect('risk', 'Risk')}
          {filterSelect('status', 'Status')}
        </div>
        <div className="flex items-center justify-between text-200 text-muted-foreground">
          <span>
            {filtered.length} of {items.length} components
          </span>
          {active ? (
            <button type="button" onClick={() => { setF({}); setPage(0); }} className="inline-flex items-center gap-100 font-semibold text-primary hover:underline">
              <X className="icon-size-100" /> Clear filters ({active})
            </button>
          ) : null}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyNote>No component matches these filters.</EmptyNote>
      ) : (
        <>
          <div className="hidden overflow-x-auto lg:block">
            <table className="w-full text-200">
              <thead className="bg-secondary text-left">
                <tr>
                  {COLS.map((col) => (
                    <th
                      key={col.key}
                      scope="col"
                      aria-sort={sort.key === col.key ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none'}
                      className={cn('whitespace-nowrap px-300 py-200 font-semibold text-muted-foreground', col.num && 'text-right', col.className)}
                    >
                      <button type="button" onClick={() => sortBy(col.key)} className="inline-flex items-center gap-100 hover:text-foreground">
                        {col.label}
                        {sort.key === col.key ? sort.dir === 1 ? <ArrowUp className="icon-size-100" /> : <ArrowDown className="icon-size-100" /> : null}
                      </button>
                    </th>
                  ))}
                  <th scope="col" className="px-300 py-200 text-right font-semibold text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody>
                {slice.map((c) => (
                  <tr key={c.componentId} className="border-t border-border hover:bg-hover">
                    <td className="whitespace-nowrap px-300 py-200 font-monospace text-100">{c.partNumber}</td>
                    <td className="max-w-[280px] truncate px-300 py-200" title={c.description}>{c.description}</td>
                    <td className="whitespace-nowrap px-300 py-200">{c.category}</td>
                    <td className="whitespace-nowrap px-300 py-200">{c.manufacturer}</td>
                    <td className="whitespace-nowrap px-300 py-200">{c.distributor}</td>
                    <td className="whitespace-nowrap px-300 py-200">{c.country}</td>
                    <td className="whitespace-nowrap px-300 py-200 text-right tabular-nums">{dash(c.leadTimeDays, (n) => `${n} d`)}</td>
                    <td className="whitespace-nowrap px-300 py-200 text-right tabular-nums">{dash(c.unitPrice, (n) => fmt.money.format(n))}</td>
                    <td className={cn('whitespace-nowrap px-300 py-200 text-right tabular-nums', shortageQty(c) > 0 && 'font-semibold text-crit')}>{dash(c.stockQty, (n) => fmt.int.format(n))}</td>
                    <td className="whitespace-nowrap px-300 py-200 text-right tabular-nums">{dash(c.demandQty, (n) => fmt.int.format(n))}</td>
                    <td className="px-300 py-200"><RiskBadge level={c.riskLevel} /></td>
                    <td className="px-300 py-200"><StatusBadge status={c.status} /></td>
                    <td className="whitespace-nowrap px-200 py-100 text-right">
                      <RowActions c={c} onView={onView} onEdit={onEdit} onDelete={onDelete} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="divide-y divide-border lg:hidden">
            {slice.map((c) => (
              <li key={c.componentId} className="p-400">
                <div className="flex items-start justify-between gap-200">
                  <button type="button" onClick={() => onView(c)} className="min-w-0 text-left">
                    <div className="font-monospace text-200 font-semibold">{c.partNumber}</div>
                    <div className="text-200 text-muted-foreground">{c.description}</div>
                  </button>
                  <RiskBadge level={c.riskLevel} />
                </div>
                <div className="mt-200 grid grid-cols-3 gap-200 text-200">
                  <div><div className="text-100 text-muted-foreground">Stock / demand</div><span className={cn('tabular-nums', shortageQty(c) > 0 && 'font-semibold text-crit')}>{dash(c.stockQty, (n) => fmt.int.format(n))} / {dash(c.demandQty, (n) => fmt.int.format(n))}</span></div>
                  <div><div className="text-100 text-muted-foreground">Lead time</div><span className="tabular-nums">{dash(c.leadTimeDays, (n) => `${n} d`)}</span></div>
                  <div><div className="text-100 text-muted-foreground">Unit price</div><span className="tabular-nums">{dash(c.unitPrice, (n) => fmt.money.format(n))}</span></div>
                </div>
                <div className="mt-200 flex items-center justify-between">
                  <div className="flex flex-wrap items-center gap-200 text-100 text-muted-foreground">
                    <StatusBadge status={c.status} /> {c.manufacturer} · {c.distributor}
                  </div>
                  <RowActions c={c} onView={onView} onEdit={onEdit} onDelete={onDelete} />
                </div>
              </li>
            ))}
          </ul>

          <nav className="flex items-center justify-between border-t border-border px-400 py-200 text-200" aria-label="Pagination">
            <span className="text-muted-foreground">
              {current * PAGE_SIZE + 1}–{Math.min((current + 1) * PAGE_SIZE, filtered.length)} of {filtered.length}
            </span>
            <div className="flex items-center gap-100">
              <Button variant="ghost" disabled={current === 0} onClick={() => setPage(current - 1)} aria-label="Previous page">
                <ChevronLeft className="icon-size-200" />
              </Button>
              <span className="tabular-nums">
                Page {current + 1} / {pages}
              </span>
              <Button variant="ghost" disabled={current >= pages - 1} onClick={() => setPage(current + 1)} aria-label="Next page">
                <ChevronRight className="icon-size-200" />
              </Button>
            </div>
          </nav>
        </>
      )}
    </Panel>
  );
}

function RowActions({ c, onView, onEdit, onDelete }: {
  c: Component;
  onView(c: Component): void;
  onEdit(c: Component): void;
  onDelete(c: Component): void;
}) {
  const btn = 'rounded-md p-200 text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring';
  return (
    <span className="inline-flex">
      <button type="button" className={btn} onClick={() => onView(c)} aria-label={`View ${c.partNumber}`}>
        <Eye className="icon-size-200" />
      </button>
      <button type="button" className={btn} onClick={() => onEdit(c)} aria-label={`Edit ${c.partNumber}`}>
        <Pencil className="icon-size-200" />
      </button>
      <button type="button" className={cn(btn, 'hover:text-destructive')} onClick={() => onDelete(c)} aria-label={`Delete ${c.partNumber}`}>
        <Trash2 className="icon-size-200" />
      </button>
    </span>
  );
}

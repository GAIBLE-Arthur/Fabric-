import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Info } from 'lucide-react';

import { cn } from '@/lib/utils';
import type { Component } from '@/services/components.service';
import {
  REASON_LABEL,
  RISK_ORDER,
  avg,
  dash,
  fmt,
  groupBy,
  priorityBand,
  priorityScore,
  riskReasons,
  shortageQty,
  type RiskReason,
} from './domain';
import { EmptyNote, Panel, RiskBadge, StatusBadge, fieldCls } from './ui';

/* ------------------------------ Suppliers ----------------------------- */

type SupplierKind = 'manufacturer' | 'distributor';

interface SupplierRow {
  name: string;
  list: Component[];
  count: number;
  avgLead: number | null;
  highRisk: number;
  delayed: number;
}

export function SuppliersPage({ items, onView }: { items: Component[]; onView(c: Component): void }) {
  const [kind, setKind] = useState<SupplierKind>('manufacturer');
  const [selected, setSelected] = useState<string | null>(null);
  const [sort, setSort] = useState<{ key: keyof Omit<SupplierRow, 'list'>; dir: 1 | -1 }>({ key: 'count', dir: -1 });

  const rows = useMemo<SupplierRow[]>(() => {
    const r = [...groupBy(items, (c) => c[kind])].map(([name, list]) => ({
      name,
      list,
      count: list.length,
      avgLead: avg(list.map((c) => c.leadTimeDays)),
      highRisk: list.filter((c) => c.riskLevel === 'High' || c.riskLevel === 'Critical').length,
      delayed: list.filter((c) => c.status === 'Delayed').length,
    }));
    return r.sort((a, b) => {
      const x = a[sort.key];
      const y = b[sort.key];
      const d = typeof x === 'string' ? x.localeCompare(String(y)) : (x ?? -1) - ((y as number | null) ?? -1);
      return d * sort.dir || a.name.localeCompare(b.name);
    });
  }, [items, kind, sort]);

  const active = rows.find((r) => r.name === selected) ?? null;
  const th = (key: keyof Omit<SupplierRow, 'list'>, label: string, num = true) => (
    <th scope="col" aria-sort={sort.key === key ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none'} className={cn('px-300 py-200 font-semibold', num && 'text-right')}>
      <button type="button" className="inline-flex items-center gap-100 hover:text-foreground" onClick={() => setSort((s) => ({ key, dir: s.key === key ? (s.dir === 1 ? -1 : 1) : -1 }))}>
        {label}
        {sort.key === key ? sort.dir === 1 ? <ArrowUp className="icon-size-100" /> : <ArrowDown className="icon-size-100" /> : null}
      </button>
    </th>
  );

  return (
    <div className="grid gap-400 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <Panel
        title="Supplier overview"
        subtitle="Derived from the Manufacturer and Distributor columns only"
        flush
        action={
          <div className="inline-flex rounded-md border border-input p-[2px] text-100" role="group" aria-label="Supplier type">
            {(['manufacturer', 'distributor'] as SupplierKind[]).map((k) => (
              <button
                key={k}
                type="button"
                aria-pressed={kind === k}
                onClick={() => { setKind(k); setSelected(null); }}
                className={cn('rounded-sm px-200 py-[2px] font-semibold capitalize', kind === k ? 'bg-primary text-primary-foreground' : 'text-muted-foreground')}
              >
                {k}s
              </button>
            ))}
          </div>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-200">
            <thead className="bg-secondary text-left text-muted-foreground">
              <tr>
                {th('name', kind === 'manufacturer' ? 'Manufacturer' : 'Distributor', false)}
                {th('count', 'Components')}
                {th('avgLead', 'Avg lead time')}
                {th('highRisk', 'High risk')}
                {th('delayed', 'Delayed')}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr
                  key={r.name}
                  aria-selected={selected === r.name}
                  className={cn('cursor-pointer border-t border-border hover:bg-hover', selected === r.name && 'bg-accent')}
                  onClick={() => setSelected(r.name)}
                >
                  <td className="px-300 py-200">
                    <button type="button" className={cn('text-left font-semibold', selected === r.name ? 'text-primary' : '')} onClick={(e) => { e.stopPropagation(); setSelected(r.name); }}>
                      {r.name}
                    </button>
                  </td>
                  <td className="px-300 py-200 text-right tabular-nums">{r.count}</td>
                  <td className="px-300 py-200 text-right tabular-nums">{r.avgLead === null ? '—' : `${Math.round(r.avgLead)} d`}</td>
                  <td className={cn('px-300 py-200 text-right tabular-nums', r.highRisk && 'font-semibold text-signal')}>{r.highRisk}</td>
                  <td className={cn('px-300 py-200 text-right tabular-nums', r.delayed && 'font-semibold text-signal')}>{r.delayed}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel title={active ? active.name : 'Associated components'} subtitle={active ? `${active.count} components` : 'Select a supplier to list its components'} flush>
        {active ? (
          <ul className="divide-y divide-border">
            {active.list.map((c) => (
              <li key={c.componentId}>
                <button type="button" onClick={() => onView(c)} className="flex w-full items-center justify-between gap-300 px-400 py-200 text-left hover:bg-hover">
                  <span className="min-w-0">
                    <span className="block font-monospace text-100 font-semibold">{c.partNumber}</span>
                    <span className="block truncate text-200 text-muted-foreground">{c.description}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-200">
                    <StatusBadge status={c.status} />
                    <RiskBadge level={c.riskLevel} />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyNote>No supplier selected.</EmptyNote>
        )}
      </Panel>
    </div>
  );
}

/* ----------------------------- Supply risks ---------------------------- */

const REASONS: RiskReason[] = ['risk', 'delayed', 'eol', 'shortage'];
type RiskSort = 'priority' | 'risk' | 'lead' | 'shortage';
const RISK_RANK: Record<string, number> = { Critical: 4, High: 3, Medium: 2, Low: 1 };

export function RiskRules() {
  return (
    <div className="rounded-md border border-border bg-secondary p-300 text-200">
      <div className="flex items-center gap-100 font-semibold">
        <Info className="icon-size-100 text-primary" /> Heuristic rules (documented, not predictions)
      </div>
      <ul className="mt-200 list-inside list-disc space-y-100 text-muted-foreground">
        <li>A component is listed if RiskLevel is High or Critical, Status is Delayed or End of Life, or StockQty &lt; DemandQty.</li>
        <li>ShortageQty = MAX(DemandQty − StockQty, 0).</li>
        <li>Priority score (0–100) = risk level (Critical 40, High 30, Medium 15, Low 5) + Delayed 20 or End of Life 15 + up to 25 for the share of demand not covered by stock + lead time (&gt;120 d: 10, &gt;60 d: 5).</li>
        <li>Bands: P1 ≥ 70, P2 ≥ 45, P3 below. The score is a sorting aid for buyers, not a validated model.</li>
      </ul>
    </div>
  );
}

export function RisksPage({ items, onView }: { items: Component[]; onView(c: Component): void }) {
  const [reasons, setReasons] = useState<RiskReason[]>([]);
  const [risk, setRisk] = useState('');
  const [sort, setSort] = useState<RiskSort>('priority');

  const rows = useMemo(() => {
    const list = items
      .map((c) => ({ c, why: riskReasons(c), score: priorityScore(c) }))
      .filter((r) => r.why.length > 0)
      .filter((r) => reasons.every((x) => r.why.includes(x)))
      .filter((r) => !risk || r.c.riskLevel === risk);
    const by: Record<RiskSort, (a: typeof list[number], b: typeof list[number]) => number> = {
      priority: (a, b) => b.score - a.score,
      risk: (a, b) => (RISK_RANK[b.c.riskLevel] ?? 0) - (RISK_RANK[a.c.riskLevel] ?? 0) || b.score - a.score,
      lead: (a, b) => (b.c.leadTimeDays ?? 0) - (a.c.leadTimeDays ?? 0),
      shortage: (a, b) => shortageQty(b.c) - shortageQty(a.c),
    };
    return list.sort(by[sort]);
  }, [items, reasons, risk, sort]);

  const bands = { P1: 0, P2: 0, P3: 0 } as Record<string, number>;
  for (const r of rows) bands[priorityBand(r.score)]++;

  return (
    <div className="space-y-400">
      <RiskRules />
      <Panel flush>
        <div className="flex flex-col gap-300 border-b border-border p-400 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-200" role="group" aria-label="Risk reasons">
            {REASONS.map((x) => {
              const on = reasons.includes(x);
              return (
                <button
                  key={x}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setReasons(on ? reasons.filter((y) => y !== x) : [...reasons, x])}
                  className={cn('rounded-full border px-300 py-100 text-200 font-medium', on ? 'border-primary bg-accent text-primary' : 'border-input text-muted-foreground hover:bg-hover')}
                >
                  {REASON_LABEL[x]} <span className="tabular-nums">({items.filter((c) => riskReasons(c).includes(x)).length})</span>
                </button>
              );
            })}
          </div>
          <div className="flex gap-200">
            <label>
              <span className="sr-only">Risk level</span>
              <select className={fieldCls} value={risk} onChange={(e) => setRisk(e.target.value)}>
                <option value="">Risk level: all</option>
                {RISK_ORDER.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </label>
            <label>
              <span className="sr-only">Sort by</span>
              <select className={fieldCls} value={sort} onChange={(e) => setSort(e.target.value as RiskSort)}>
                <option value="priority">Sort: priority</option>
                <option value="risk">Sort: risk level</option>
                <option value="lead">Sort: lead time</option>
                <option value="shortage">Sort: shortage</option>
              </select>
            </label>
          </div>
        </div>
        <div className="flex gap-400 border-b border-border px-400 py-200 text-200">
          <span><strong className="text-crit">{bands.P1}</strong> P1</span>
          <span><strong className="text-signal">{bands.P2}</strong> P2</span>
          <span><strong>{bands.P3}</strong> P3</span>
          <span className="ml-auto text-muted-foreground">{rows.length} components at risk</span>
        </div>
        {rows.length === 0 ? (
          <EmptyNote>No component matches these risk filters.</EmptyNote>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-200">
              <thead className="bg-secondary text-left text-muted-foreground">
                <tr>
                  <th className="px-400 py-200 font-semibold">Priority</th>
                  <th className="px-300 py-200 font-semibold">Component</th>
                  <th className="px-300 py-200 font-semibold">Risk</th>
                  <th className="hidden px-300 py-200 font-semibold md:table-cell">Status</th>
                  <th className="hidden px-300 py-200 text-right font-semibold sm:table-cell">Lead time</th>
                  <th className="px-300 py-200 text-right font-semibold">Stock / demand</th>
                  <th className="px-300 py-200 text-right font-semibold">Shortage</th>
                  <th className="hidden px-400 py-200 font-semibold xl:table-cell">Flagged for</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ c, why, score }) => (
                  <tr key={c.componentId} className="cursor-pointer border-t border-border hover:bg-hover" onClick={() => onView(c)}>
                    <td className="px-400 py-200">
                      <span className={cn('rounded-sm px-200 py-[2px] font-semibold tabular-nums', score >= 70 ? 'bg-crit-soft text-crit' : score >= 45 ? 'bg-signal-soft text-signal' : 'bg-secondary')}>
                        {priorityBand(score)} · {score}
                      </span>
                    </td>
                    <td className="px-300 py-200">
                      <button type="button" className="font-monospace text-100 font-semibold text-primary hover:underline" onClick={(e) => { e.stopPropagation(); onView(c); }}>
                        {c.partNumber}
                      </button>
                      <div className="max-w-[240px] truncate text-muted-foreground">{c.manufacturer} · {c.distributor}</div>
                    </td>
                    <td className="px-300 py-200"><RiskBadge level={c.riskLevel} /></td>
                    <td className="hidden px-300 py-200 md:table-cell"><StatusBadge status={c.status} /></td>
                    <td className="hidden px-300 py-200 text-right tabular-nums sm:table-cell">{dash(c.leadTimeDays, (n) => `${n} d`)}</td>
                    <td className="whitespace-nowrap px-300 py-200 text-right tabular-nums">
                      {dash(c.stockQty, (n) => fmt.int.format(n))} / {dash(c.demandQty, (n) => fmt.int.format(n))}
                    </td>
                    <td className={cn('px-300 py-200 text-right tabular-nums', shortageQty(c) > 0 && 'font-semibold text-crit')}>{fmt.int.format(shortageQty(c))}</td>
                    <td className="hidden px-400 py-200 text-muted-foreground xl:table-cell">{why.map((w) => REASON_LABEL[w]).join(' · ')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}

/* ------------------------------- Settings ------------------------------ */

export function SettingsPage({ user, count, lastLoaded, isDark, onToggleTheme }: {
  user: string;
  count: number;
  lastLoaded: Date | null;
  isDark: boolean;
  onToggleTheme(): void;
}) {
  const row = (k: string, v: React.ReactNode) => (
    <div className="grid grid-cols-[160px_1fr] gap-300 border-t border-border py-200 first:border-t-0">
      <dt className="text-200 text-muted-foreground">{k}</dt>
      <dd className="text-200">{v}</dd>
    </div>
  );
  return (
    <div className="grid gap-400 lg:grid-cols-2">
      <Panel title="Data source">
        <dl>
          {row('Fabric workspace', 'salut')}
          {row('SQL database', 'DB')}
          {row('Table', <code className="font-monospace">dbo.ComponentsPOC</code>)}
          {row('Connector', <span><code className="font-monospace">fabric-sqldatabase</code> · alias <code className="font-monospace">components</code> · read, create, update, delete</span>)}
          {row('Rows loaded', String(count))}
          {row('Last refresh', lastLoaded ? lastLoaded.toLocaleString('en-US') : '—')}
          {row('ComponentID on create', 'SQL assigns it (IDENTITY). If SQL rejects the insert, the app retries once with MAX(ComponentID) + 1 read from the table.')}
        </dl>
      </Panel>
      <Panel title="Session and display">
        <dl>
          {row('Signed in as', user || 'Unknown user')}
          {row('Authentication', 'Microsoft Entra ID through Fabric. No credential or token is stored by this app.')}
          {row(
            'Theme',
            <button type="button" onClick={onToggleTheme} className="font-semibold text-primary hover:underline">
              {isDark ? 'Dark — switch to light' : 'Light — switch to dark'}
            </button>
          )}
          {row('Environment', 'Proof of Concept — synthetic data')}
        </dl>
      </Panel>
      <div className="lg:col-span-2">
        <RiskRules />
      </div>
    </div>
  );
}

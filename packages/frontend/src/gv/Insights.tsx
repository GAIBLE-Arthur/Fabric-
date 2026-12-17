import { useMemo, useState } from 'react';

import { cn } from '@/lib/utils';
import type { Component } from '@/services/components.service';
import {
  LEAD_BUCKETS,
  RISK_ORDER,
  avg,
  fmt,
  groupBy,
  inventoryValue,
  kpis,
  priorityBand,
  priorityScore,
  riskReasons,
  riskTone,
  shortageQty,
} from './domain';
import type { Go } from './nav';
import { BarList, Columns, Donut, Kpi, Panel, RiskBadge, StatusBadge, type Datum } from './ui';

const byCount = (items: Component[], key: (c: Component) => string): Datum[] =>
  [...groupBy(items, key)].map(([label, l]) => ({ label, value: l.length })).sort((a, b) => b.value - a.value);

function riskData(items: Component[]): Datum[] {
  return RISK_ORDER.map((r) => ({ label: r, value: items.filter((c) => c.riskLevel === r).length, tone: riskTone(r).fill }));
}

function leadDistribution(items: Component[]): Datum[] {
  return LEAD_BUCKETS.map(([label, lo, hi]) => ({
    label,
    value: items.filter((c) => c.leadTimeDays !== null && c.leadTimeDays >= lo && c.leadTimeDays <= hi).length,
    tone: lo > 120 ? 'bg-signal' : lo > 60 ? 'bg-warn' : 'bg-primary',
  }));
}

function topRisk(items: Component[], n = 10) {
  return [...items]
    .map((c) => ({ c, score: priorityScore(c) }))
    .sort((a, b) => b.score - a.score || (b.c.leadTimeDays ?? 0) - (a.c.leadTimeDays ?? 0))
    .slice(0, n);
}

export function Dashboard({ items, go, onView }: { items: Component[]; go: Go; onView(c: Component): void }) {
  const k = useMemo(() => kpis(items), [items]);
  const shortages = useMemo(
    () =>
      items
        .filter((c) => shortageQty(c) > 0)
        .sort((a, b) => shortageQty(b) - shortageQty(a))
        .slice(0, 8)
        .map((c) => ({ label: c.partNumber, value: shortageQty(c), tone: riskTone(c.riskLevel).fill })),
    [items]
  );
  const top = useMemo(() => topRisk(items), [items]);

  return (
    <div className="space-y-400">
      <div className="grid grid-cols-2 gap-300 md:grid-cols-3 xl:grid-cols-6">
        <Kpi label="Total components" value={fmt.int.format(k.total)} onClick={() => go('components')} />
        <Kpi label="Critical risk" value={String(k.critical)} tone={k.critical ? 'text-crit' : undefined} onClick={() => go('components', { risk: 'Critical' })} />
        <Kpi label="High risk" value={String(k.high)} tone={k.high ? 'text-signal' : undefined} onClick={() => go('components', { risk: 'High' })} />
        <Kpi label="Delayed" value={String(k.delayed)} tone={k.delayed ? 'text-signal' : undefined} onClick={() => go('components', { status: 'Delayed' })} />
        <Kpi label="Average lead time" value={k.avgLead === null ? '—' : `${Math.round(k.avgLead)} days`} />
        <Kpi label="Total inventory value" value={fmt.money0.format(k.value)} hint="Σ UnitPrice × StockQty" />
      </div>

      <div className="grid gap-400 lg:grid-cols-3">
        <Panel title="Components by risk level">
          <Donut data={riskData(items)} center={String(k.total)} onSelect={(r) => go('components', { risk: r })} />
        </Panel>
        <Panel title="Components by category">
          <BarList data={byCount(items, (c) => c.category)} format={String} onSelect={(v) => go('components', { category: v })} />
        </Panel>
        <Panel title="Components by country">
          <BarList data={byCount(items, (c) => c.country)} format={String} onSelect={(v) => go('components', { country: v })} />
        </Panel>
      </div>

      <div className="grid gap-400 lg:grid-cols-2">
        <Panel title="Lead time distribution" subtitle="Number of components per lead-time band (days)">
          <Columns data={leadDistribution(items)} format={String} />
        </Panel>
        <Panel title="Stock shortages" subtitle="ShortageQty = MAX(DemandQty − StockQty, 0), largest first">
          {shortages.length ? (
            <BarList data={shortages} format={(n) => fmt.int.format(n)} labelWidth={140} onSelect={(pn) => go('components', { search: pn })} />
          ) : (
            <p className="text-200 text-muted-foreground">No component has stock below demand.</p>
          )}
        </Panel>
      </div>

      <Panel title="Ten highest-risk components" subtitle="Ranked by the priority score documented on the Supply Risks page" flush>
        <div className="overflow-x-auto">
          <table className="w-full text-200">
            <thead className="bg-secondary text-left text-muted-foreground">
              <tr>
                <th className="px-400 py-200 font-semibold">#</th>
                <th className="px-300 py-200 font-semibold">Part number</th>
                <th className="hidden px-300 py-200 font-semibold md:table-cell">Manufacturer</th>
                <th className="px-300 py-200 font-semibold">Risk</th>
                <th className="hidden px-300 py-200 font-semibold sm:table-cell">Status</th>
                <th className="hidden px-300 py-200 text-right font-semibold md:table-cell">Lead time</th>
                <th className="hidden px-300 py-200 text-right font-semibold sm:table-cell">Shortage</th>
                <th className="px-400 py-200 text-right font-semibold">Priority</th>
              </tr>
            </thead>
            <tbody>
              {top.map(({ c, score }, i) => (
                <tr key={c.componentId} className="cursor-pointer border-t border-border hover:bg-hover" onClick={() => onView(c)}>
                  <td className="px-400 py-200 tabular-nums text-muted-foreground">{i + 1}</td>
                  <td className="px-300 py-200">
                    <button type="button" className="font-monospace text-100 font-semibold text-primary hover:underline" onClick={(e) => { e.stopPropagation(); onView(c); }}>
                      {c.partNumber}
                    </button>
                    <div className="max-w-[260px] truncate text-muted-foreground">{c.description}</div>
                  </td>
                  <td className="hidden px-300 py-200 md:table-cell">{c.manufacturer}</td>
                  <td className="px-300 py-200"><RiskBadge level={c.riskLevel} /></td>
                  <td className="hidden px-300 py-200 sm:table-cell"><StatusBadge status={c.status} /></td>
                  <td className="hidden px-300 py-200 text-right tabular-nums md:table-cell">{c.leadTimeDays ?? '—'} d</td>
                  <td className={cn('hidden px-300 py-200 text-right tabular-nums sm:table-cell', shortageQty(c) > 0 && 'font-semibold text-crit')}>
                    {fmt.int.format(shortageQty(c))}
                  </td>
                  <td className="px-400 py-200 text-right">
                    <span className="rounded-sm bg-secondary px-200 py-[2px] font-semibold tabular-nums">
                      {priorityBand(score)} · {score}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {top.length && !riskReasons(top[top.length - 1].c).length ? (
          <p className="border-t border-border px-400 py-200 text-100 text-muted-foreground">Some ranked components have no active risk flag.</p>
        ) : null}
      </Panel>
    </div>
  );
}

type LeadMetric = 'avg' | 'max';

export function Analytics({ items, go }: { items: Component[]; go: Go }) {
  const [leadMetric, setLeadMetric] = useState<LeadMetric>('avg');
  const leadBy = (key: (c: Component) => string): Datum[] =>
    [...groupBy(items, key)]
      .map(([label, l]) => {
        const values = l.map((c) => c.leadTimeDays);
        const v = leadMetric === 'avg' ? avg(values) : Math.max(...values.filter((x): x is number => x !== null), 0);
        return { label, value: Math.round(v ?? 0) };
      })
      .sort((a, b) => b.value - a.value);

  const valueByCategory = [...groupBy(items, (c) => c.category)]
    .map(([label, l]) => ({ label, value: l.reduce((s, c) => s + inventoryValue(c), 0) }))
    .sort((a, b) => b.value - a.value);
  const shortageByCategory = [...groupBy(items, (c) => c.category)]
    .map(([label, l]) => ({ label, value: l.reduce((s, c) => s + shortageQty(c), 0), tone: 'bg-crit' }))
    .filter((d) => d.value > 0)
    .sort((a, b) => b.value - a.value);
  const riskByCategory = [...groupBy(items, (c) => c.category)].sort((a, b) => b[1].length - a[1].length);

  const toggle = (
    <div className="inline-flex rounded-md border border-input p-[2px] text-100" role="group" aria-label="Lead-time metric">
      {(['avg', 'max'] as LeadMetric[]).map((m) => (
        <button
          key={m}
          type="button"
          aria-pressed={leadMetric === m}
          onClick={() => setLeadMetric(m)}
          className={cn('rounded-sm px-200 py-[2px] font-semibold', leadMetric === m ? 'bg-primary text-primary-foreground' : 'text-muted-foreground')}
        >
          {m === 'avg' ? 'Average' : 'Maximum'}
        </button>
      ))}
    </div>
  );

  return (
    <div className="space-y-400">
      <div className="grid gap-400 lg:grid-cols-2">
        <Panel title="Lead time by manufacturer" subtitle="Days. Click a bar to see its components." action={toggle}>
          <BarList data={leadBy((c) => c.manufacturer)} format={(n) => `${n} d`} labelWidth={150} onSelect={(v) => go('components', { manufacturer: v })} />
        </Panel>
        <Panel title="Lead time by category" subtitle="Days" action={toggle}>
          <BarList data={leadBy((c) => c.category)} format={(n) => `${n} d`} onSelect={(v) => go('components', { category: v })} />
        </Panel>
      </div>

      <Panel title="Risk distribution by category" subtitle="Share of components per risk level">
        <ul className="space-y-200">
          {riskByCategory.map(([cat, l]) => (
            <li key={cat} className="flex items-center gap-300">
              <button type="button" onClick={() => go('components', { category: cat })} className="w-[140px] shrink-0 truncate text-left text-200 text-muted-foreground hover:text-foreground" title={cat}>
                {cat}
              </button>
              <div className="flex h-[14px] flex-1 overflow-hidden rounded-sm bg-muted">
                {RISK_ORDER.map((r) => {
                  const n = l.filter((c) => c.riskLevel === r).length;
                  return n ? <span key={r} className={riskTone(r).fill} style={{ width: `${(n / l.length) * 100}%` }} title={`${cat} · ${r}: ${n}`} /> : null;
                })}
              </div>
              <span className="w-[24px] text-right text-100 tabular-nums">{l.length}</span>
            </li>
          ))}
        </ul>
        <div className="mt-300 flex flex-wrap gap-300 text-100 text-muted-foreground">
          {RISK_ORDER.map((r) => (
            <span key={r} className="inline-flex items-center gap-100">
              <span className={cn('size-[10px] rounded-sm', riskTone(r).fill)} /> {r}
            </span>
          ))}
        </div>
      </Panel>

      <div className="grid gap-400 lg:grid-cols-3">
        <Panel title="Inventory value by category" subtitle="Σ UnitPrice × StockQty">
          <BarList data={valueByCategory} format={(n) => fmt.compactMoney.format(n)} onSelect={(v) => go('components', { category: v })} />
        </Panel>
        <Panel title="Shortages by category" subtitle="Σ ShortageQty (units)">
          {shortageByCategory.length ? (
            <BarList data={shortageByCategory} format={(n) => fmt.int.format(n)} onSelect={(v) => go('components', { category: v })} />
          ) : (
            <p className="text-200 text-muted-foreground">No shortages.</p>
          )}
        </Panel>
        <Panel title="Components by country">
          <BarList data={byCount(items, (c) => c.country)} format={String} onSelect={(v) => go('components', { country: v })} />
        </Panel>
      </div>
    </div>
  );
}

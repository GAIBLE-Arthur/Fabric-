import { GridArt } from './GridArt';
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
import { BarList, Columns, Donut, Panel, RiskBadge, StatusBadge, type Datum } from './ui';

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

const tileCls = 'relative flex min-h-[176px] min-w-0 flex-col rounded-[3px] bg-card p-400 text-left shadow-[0_1px_4px_rgb(22_64_90/0.25)]';

function Num({ v, tone, unit }: { v: string; tone?: string; unit?: string }) {
  return (
    <div className="mt-auto pt-300 text-right">
      <span className={cn('font-heading text-[length:48px] font-light leading-none tabular-nums', tone)}>{v}</span>
      {unit ? <div className="mt-100 text-100 text-muted-foreground">{unit}</div> : null}
    </div>
  );
}

function Tile({ title, sub, onClick, wide, full, children }: { title: string; sub?: string; onClick?: () => void; wide?: boolean; full?: boolean; children: React.ReactNode }) {
  const body = (
    <>
      <h3 className="font-heading text-300 font-semibold leading-tight">{title}</h3>
      {sub ? <p className="text-200 text-muted-foreground">{sub}</p> : null}
      {children}
    </>
  );
  const cls = cn(tileCls, wide && 'sm:col-span-2', full && 'xl:col-span-6');
  return onClick ? (
    <button type="button" onClick={onClick} className={cn(cls, 'transition-shadow hover:shadow-[0_4px_12px_rgb(22_64_90/0.32)]')}>{body}</button>
  ) : (
    <div className={cls}>{body}</div>
  );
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

  const avail = items.filter((c) => c.status === 'Available').length;
  const countries = byCount(items, (c) => c.country).slice(0, 4);
  const cats = [...groupBy(items, (c) => c.category)]
    .map(([label, l]) => ({ label, a: l.reduce((s, c) => s + inventoryValue(c), 0), b: l.reduce((s, c) => s + (c.demandQty ?? 0) * (c.unitPrice ?? 0), 0) }))
    .sort((x, y) => y.a - x.a)
    .slice(0, 3);
  const catMax = Math.max(...cats.flatMap((c) => [c.a, c.b]), 1);
  const riskyShare = (country: string) => {
    const l = items.filter((c) => c.country === country);
    return l.length ? Math.round((l.filter((c) => c.riskLevel === 'High' || c.riskLevel === 'Critical').length / l.length) * 100) : 0;
  };

  return (
    <div className="space-y-400">
      <div className="grid grid-cols-1 gap-300 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6">
        <Tile title="Total components" sub="Fabric SQL" onClick={() => go('components')}><Num v={fmt.int.format(k.total)} unit="components" /></Tile>
        <Tile title="Critical risk" sub="To handle first" onClick={() => go('components', { risk: 'Critical' })}><Num v={String(k.critical)} tone={k.critical ? 'text-crit' : undefined} unit="components" /></Tile>
        <Tile title="Supply chain" wide>
          <GridArt className="absolute inset-0 size-full rounded-[3px]" />
          <div className="absolute inset-0 rounded-[3px] bg-gradient-to-t from-black/70 via-transparent to-black/20" />
          <div className="relative mt-auto text-white">
            <b className="block text-300">Transmission grid components</b>
            <span className="text-200">Where one missing part stops a line.</span>
          </div>
        </Tile>
        <Tile title="Total inventory value" sub="UnitPrice × StockQty"><Num v={fmt.money0.format(k.value)} unit="USD" /></Tile>
        <Tile title="Average lead time" sub="All suppliers"><Num v={k.avgLead === null ? '—' : String(Math.round(k.avgLead))} tone="text-signal" unit="days" /></Tile>
        <Tile title="Delayed" sub="Status Delayed" onClick={() => go('components', { status: 'Delayed' })}><Num v={String(k.delayed)} tone={k.delayed ? 'text-crit' : undefined} unit="components" /></Tile>
        <Tile title="High risk" sub="High level" onClick={() => go('components', { risk: 'High' })}><Num v={String(k.high)} tone={k.high ? 'text-signal' : undefined} unit="components" /></Tile>
        <Tile title="Availability" sub="Status Available"><Num v={`${k.total ? Math.round((avail / k.total) * 100) : 0}%`} tone="text-ok" /></Tile>
        <Tile title="Below demand" sub="Stock < demand" onClick={() => go('components')}><Num v={String(items.filter((c) => shortageQty(c) > 0).length)} tone="text-signal" unit="components" /></Tile>
        <Tile title="Exposure by country" sub="High + critical share" wide>
          <ul className="mt-300 space-y-200">
            {countries.map((c) => (
              <li key={c.label} className="text-100 text-muted-foreground">
                <div className="flex justify-between"><span>{c.label}</span><span>{riskyShare(c.label)}%</span></div>
                <div className="mt-[2px] h-[6px] rounded-[1px] bg-muted"><div className={cn('h-full', riskyShare(c.label) > 40 ? 'bg-crit' : 'bg-signal')} style={{ width: `${riskyShare(c.label)}%` }} /></div>
              </li>
            ))}
          </ul>
        </Tile>
        <Tile title="Value by category" sub="Stock vs demand, USD" wide full>
          <ul className="mt-300 space-y-200">
            {cats.map((c) => (
              <li key={c.label} className="grid grid-cols-[96px_1fr] items-center gap-200 text-100 text-muted-foreground">
                <span className="truncate" title={c.label}>{c.label}</span>
                <div className="space-y-[2px]">
                  <div className="h-[8px] bg-[#16405a]" style={{ width: `${(c.a / catMax) * 100}%` }} />
                  <div className="h-[8px] bg-[#a9cbdc]" style={{ width: `${(c.b / catMax) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </Tile>
      </div>

      <div className="grid gap-400 lg:grid-cols-3">
        <Panel title="Components by risk level">
          <Donut data={riskData(items)} center={String(k.total)} onSelect={(r) => go('components', { risk: r })} />
        </Panel>
        <Panel title="Components by category">
          <BarList data={byCount(items, (c) => c.category)} format={String} onSelect={(v) => go('components', { category: v })} />
        </Panel>
        <Panel title="Stock shortages" subtitle="ShortageQty = MAX(DemandQty − StockQty, 0)">
          {shortages.length ? (
            <BarList data={shortages} format={(n) => fmt.int.format(n)} labelWidth={130} onSelect={(v) => go('components', { search: v })} />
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
                    <button type="button" className="font-monospace text-200 font-semibold text-primary hover:underline" onClick={(e) => { e.stopPropagation(); onView(c); }}>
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
    <div className="inline-flex border border-input p-[2px] text-100" role="group" aria-label="Lead-time metric">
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

      <Panel title="Lead time distribution" subtitle="Number of components per lead-time band (days)">
        <Columns data={leadDistribution(items)} format={String} />
      </Panel>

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

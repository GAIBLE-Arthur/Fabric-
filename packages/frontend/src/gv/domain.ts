import type { Component } from '@/services/components.service';

export const RISK_ORDER = ['Critical', 'High', 'Medium', 'Low'] as const;

/** Red for Critical, orange for High, amber for Medium, green for Low. */
export const RISK_TONE: Record<string, { text: string; soft: string; fill: string }> = {
  Critical: { text: 'text-crit', soft: 'bg-crit-soft text-crit', fill: 'bg-crit' },
  High: { text: 'text-signal', soft: 'bg-signal-soft text-signal', fill: 'bg-signal' },
  Medium: { text: 'text-warn', soft: 'bg-warn-soft text-warn', fill: 'bg-warn' },
  Low: { text: 'text-ok', soft: 'bg-ok-soft text-ok', fill: 'bg-ok' },
};
export const riskTone = (r: string) =>
  RISK_TONE[r] ?? { text: 'text-muted-foreground', soft: 'bg-muted text-muted-foreground', fill: 'bg-muted-foreground' };

export const DEFAULT_STATUSES = ['Available', 'In Transit', 'Delayed', 'End of Life'];

export const STATUS_TONE: Record<string, string> = {
  Available: 'bg-ok-soft text-ok',
  'In Stock': 'bg-ok-soft text-ok',
  'In Transit': 'bg-info-soft text-info',
  'On Order': 'bg-info-soft text-info',
  Delayed: 'bg-signal-soft text-signal',
  'End of Life': 'bg-muted text-muted-foreground',
  Obsolete: 'bg-muted text-muted-foreground',
};
export const statusTone = (s: string) => STATUS_TONE[s] ?? 'bg-secondary text-foreground';

export const fmt = {
  int: new Intl.NumberFormat('en-US'),
  money0: new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }),
  money: new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 4 }),
  compactMoney: new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1 }),
};
export const dash = (v: number | null, f: (n: number) => string) => (v === null ? '—' : f(v));

export const inventoryValue = (c: Component) => (c.unitPrice ?? 0) * (c.stockQty ?? 0);
export const shortageQty = (c: Component) => Math.max((c.demandQty ?? 0) - (c.stockQty ?? 0), 0);

/* ------------------------------------------------------------------ */
/* Supply-risk heuristics. These are documented rules, not predictions. */
/* ------------------------------------------------------------------ */

export type RiskReason = 'risk' | 'delayed' | 'eol' | 'shortage';

export const REASON_LABEL: Record<RiskReason, string> = {
  risk: 'High / Critical risk',
  delayed: 'Delayed',
  eol: 'End of Life',
  shortage: 'Stock below demand',
};

export function riskReasons(c: Component): RiskReason[] {
  const r: RiskReason[] = [];
  if (c.riskLevel === 'High' || c.riskLevel === 'Critical') r.push('risk');
  if (c.status === 'Delayed') r.push('delayed');
  if (c.status === 'End of Life') r.push('eol');
  if (shortageQty(c) > 0) r.push('shortage');
  return r;
}

const RISK_POINTS: Record<string, number> = { Critical: 40, High: 30, Medium: 15, Low: 5 };

/**
 * Priority score (0–100), heuristic:
 * - risk level: Critical 40, High 30, Medium 15, Low 5
 * - delivery: Delayed +20, End of Life +15
 * - shortage: up to +25, proportional to ShortageQty / DemandQty
 * - lead time: +10 if over 120 days, +5 if over 60 days
 * Priority bands: P1 ≥ 70, P2 ≥ 45, otherwise P3.
 */
export function priorityScore(c: Component): number {
  let s = RISK_POINTS[c.riskLevel] ?? 0;
  if (c.status === 'Delayed') s += 20;
  else if (c.status === 'End of Life') s += 15;
  const demand = c.demandQty ?? 0;
  if (demand > 0) s += Math.round(25 * Math.min(shortageQty(c) / demand, 1));
  const lead = c.leadTimeDays ?? 0;
  if (lead > 120) s += 10;
  else if (lead > 60) s += 5;
  return Math.min(s, 100);
}
export const priorityBand = (score: number) => (score >= 70 ? 'P1' : score >= 45 ? 'P2' : 'P3');

/* ---------------------------- Aggregation --------------------------- */

export function groupBy<T>(items: T[], key: (t: T) => string): Map<string, T[]> {
  const m = new Map<string, T[]>();
  for (const it of items) {
    const k = key(it) || '—';
    const list = m.get(k);
    if (list) list.push(it);
    else m.set(k, [it]);
  }
  return m;
}

export function avg(values: (number | null)[]): number | null {
  const v = values.filter((x): x is number => x !== null);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
}

export const LEAD_BUCKETS: [string, number, number][] = [
  ['0–30', 0, 30],
  ['31–60', 31, 60],
  ['61–90', 61, 90],
  ['91–120', 91, 120],
  ['121–180', 121, 180],
  ['180+', 181, Infinity],
];

export function kpis(items: Component[]) {
  return {
    total: items.length,
    critical: items.filter((c) => c.riskLevel === 'Critical').length,
    high: items.filter((c) => c.riskLevel === 'High').length,
    delayed: items.filter((c) => c.status === 'Delayed').length,
    avgLead: avg(items.map((c) => c.leadTimeDays)),
    value: items.reduce((s, c) => s + inventoryValue(c), 0),
    shortages: items.filter((c) => shortageQty(c) > 0).length,
  };
}

export const uniqueSorted = (items: Component[], key: (c: Component) => string) =>
  [...new Set(items.map(key).filter(Boolean))].sort((a, b) => a.localeCompare(b));

/* -------------------------------- CSV ------------------------------- */

const CSV_HEADERS: [keyof Component, string][] = [
  ['componentId', 'ComponentID'],
  ['partNumber', 'PartNumber'],
  ['description', 'Description'],
  ['category', 'Category'],
  ['manufacturer', 'Manufacturer'],
  ['distributor', 'Distributor'],
  ['country', 'Country'],
  ['leadTimeDays', 'LeadTimeDays'],
  ['unitPrice', 'UnitPrice'],
  ['stockQty', 'StockQty'],
  ['demandQty', 'DemandQty'],
  ['riskLevel', 'RiskLevel'],
  ['status', 'Status'],
];

export function toCsv(items: Component[]): string {
  const cell = (v: unknown) => {
    const s = v === null || v === undefined ? '' : String(v);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [
    CSV_HEADERS.map(([, h]) => h).join(','),
    ...items.map((c) => CSV_HEADERS.map(([k]) => cell(c[k])).join(',')),
  ].join('\r\n');
}

export function downloadCsv(items: Component[], name = 'components.csv') {
  const blob = new Blob(['\uFEFF' + toCsv(items)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

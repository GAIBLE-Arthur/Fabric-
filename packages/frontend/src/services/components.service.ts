import type { CrudApi } from '@/components/useCrud';
import { getRayfinClient } from '@/lib/rayfin-client';

/** Une ligne de dbo.Components telle que l'interface la manipule. */
export interface ComponentRow {
  id: string;
  partNumber: string;
  componentName: string;
  category: string;
  manufacturer: string;
  supplier: string;
  country: string;
  leadTimeDays: number;
  priceUSD: number;
  stockQty: number;
  reorderPoint: number;
  riskLevel: string;
  status: string;
}

export type ComponentInput = Omit<ComponentRow, 'id'>;

export const RISK_LEVELS = ['Low', 'Medium', 'High', 'Critical'] as const;
export const STATUSES = ['Available', 'On Order', 'Delayed', 'End of Life'] as const;

export const RISK_LABEL: Record<string, string> = {
  Low: 'Faible',
  Medium: 'Moyen',
  High: 'Élevé',
  Critical: 'Critique',
};

export const STATUS_LABEL: Record<string, string> = {
  Available: 'Disponible',
  'On Order': 'Commandé',
  Delayed: 'En retard',
  'End of Life': 'Fin de vie',
};

const FIELDS = [
  'componentId',
  'partNumber',
  'componentName',
  'category',
  'manufacturer',
  'supplier',
  'country',
  'leadTimeDays',
  'priceUSD',
  'stockQty',
  'reorderPoint',
  'riskLevel',
  'status',
] as const;

type Raw = Partial<Record<(typeof FIELDS)[number], string | number | null>>;

const TEXT_KEYS = [
  'partNumber',
  'componentName',
  'category',
  'manufacturer',
  'supplier',
  'country',
  'riskLevel',
  'status',
] as const;
const NUMBER_KEYS = [
  'leadTimeDays',
  'priceUSD',
  'stockQty',
  'reorderPoint',
] as const;

function toNumber(value: string | number | null | undefined): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

/** Convertit ce que renvoie l'API ; ne garde que les champs présents. */
function fromRaw(raw: Raw): Partial<ComponentRow> {
  const row: Partial<ComponentRow> = {};
  if (raw.componentId !== undefined && raw.componentId !== null)
    row.id = String(raw.componentId);
  for (const k of TEXT_KEYS)
    if (raw[k] !== undefined) row[k] = raw[k] === null ? '' : String(raw[k]);
  for (const k of NUMBER_KEYS)
    if (raw[k] !== undefined) row[k] = toNumber(raw[k]);
  return row;
}

function toFull(raw: Raw): ComponentRow {
  return {
    id: '',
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
    ...fromRaw(raw),
  };
}

/** Ne garde que les colonnes de la table, texte nettoyé. */
function toWrite(input: Partial<ComponentInput>): Partial<ComponentInput> {
  const out: Partial<ComponentInput> = {};
  for (const k of TEXT_KEYS) {
    const v = input[k];
    if (v !== undefined) out[k] = v.trim();
  }
  for (const k of NUMBER_KEYS) {
    const v = input[k];
    if (v !== undefined) out[k] = v;
  }
  return out;
}

async function table() {
  return (await getRayfinClient()).connectors.components.Components;
}

export const componentsApi: CrudApi<ComponentRow> = {
  async list() {
    const rows = await (await table())
      .select([...FIELDS])
      .orderBy({ componentId: 'asc' })
      .first(5000)
      .execute();
    return (rows as Raw[]).map(toFull);
  },
  async create(input) {
    const created = await (await table()).create(
      toWrite(input) as ComponentInput
    );
    return toFull(created as Raw);
  },
  async update(id, patch) {
    const saved = await (await table()).update(
      { componentId: Number(id) },
      toWrite(patch)
    );
    const row = fromRaw(saved as Raw);
    delete row.id;
    return row;
  },
  async remove(id) {
    await (await table()).delete({ componentId: Number(id) });
  },
};

export const isBelowReorder = (c: ComponentRow) =>
  c.status !== 'End of Life' && c.stockQty < c.reorderPoint;

export const stockValue = (c: ComponentRow) => c.stockQty * c.priceUSD;

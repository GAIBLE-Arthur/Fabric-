import { getRayfinClient } from '@/lib/rayfin-client';

/**
 * One row of dbo.ComponentsPOC. Fabric SQL is the single source of truth:
 * every function below reads from or writes to the table through the native
 * fabric-sqldatabase connector. Nothing is cached in browser storage.
 */
export interface Component {
  componentId: number;
  partNumber: string;
  description: string;
  category: string;
  manufacturer: string;
  distributor: string;
  country: string;
  leadTimeDays: number | null;
  unitPrice: number | null;
  stockQty: number | null;
  demandQty: number | null;
  riskLevel: string;
  status: string;
}

export type ComponentInput = Omit<Component, 'componentId'>;

export const COLUMNS = [
  'componentId',
  'partNumber',
  'description',
  'category',
  'manufacturer',
  'distributor',
  'country',
  'leadTimeDays',
  'unitPrice',
  'stockQty',
  'demandQty',
  'riskLevel',
  'status',
] as const;

const TEXT = [
  'partNumber',
  'description',
  'category',
  'manufacturer',
  'distributor',
  'country',
  'riskLevel',
  'status',
] as const;
const NUMERIC = ['leadTimeDays', 'unitPrice', 'stockQty', 'demandQty'] as const;

type Raw = Partial<Record<(typeof COLUMNS)[number], string | number | null>>;

function num(v: string | number | null | undefined): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

export function fromRaw(raw: Raw): Component {
  const c = { componentId: Number(raw.componentId) } as Component;
  for (const k of TEXT) c[k] = raw[k] === null || raw[k] === undefined ? '' : String(raw[k]);
  for (const k of NUMERIC) c[k] = num(raw[k]);
  return c;
}

function toWrite(input: Partial<ComponentInput>) {
  const out: Record<string, string | number> = {};
  for (const k of TEXT) {
    const v = input[k];
    if (v !== undefined) out[k] = v.trim();
  }
  for (const k of NUMERIC) {
    const v = input[k];
    if (v !== undefined && v !== null) out[k] = v;
  }
  return out;
}

async function table() {
  const client = await getRayfinClient();
  return client.connectors.components.ComponentsPOC;
}

export async function listComponents(): Promise<Component[]> {
  const rows = await (await table())
    .select([...COLUMNS])
    .orderBy({ componentId: 'asc' })
    .first(10000)
    .execute();
  return (rows as Raw[]).map(fromRaw);
}

/**
 * Inserts a row. ComponentID generation, in order:
 * 1. let SQL assign it (works when the column is IDENTITY or has a default);
 * 2. if SQL rejects an insert without ComponentID, retry once with
 *    MAX(ComponentID) + 1, read fresh from the table just before the insert.
 */
export async function createComponent(input: ComponentInput): Promise<Component> {
  const t = await table();
  const payload = toWrite(input);
  try {
    return fromRaw((await t.create(payload as never)) as Raw);
  } catch (firstError) {
    const latest = await t
      .select(['componentId'])
      .orderBy({ componentId: 'desc' })
      .first(1)
      .execute();
    const nextId = (Number((latest as Raw[])[0]?.componentId) || 0) + 1;
    try {
      return fromRaw((await t.create({ ...payload, componentId: nextId } as never)) as Raw);
    } catch {
      throw firstError;
    }
  }
}

export async function updateComponent(id: number, patch: Partial<ComponentInput>): Promise<Component> {
  const saved = await (await table()).update({ componentId: id }, toWrite(patch));
  return fromRaw(saved as Raw);
}

export async function deleteComponent(id: number): Promise<void> {
  await (await table()).delete({ componentId: id });
}

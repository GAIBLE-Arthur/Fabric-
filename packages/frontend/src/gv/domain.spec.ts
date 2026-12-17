import { describe, expect, it, vi } from 'vitest';

import type { Component } from '@/services/components.service';
import { inventoryValue, priorityBand, priorityScore, riskReasons, shortageQty, toCsv } from './domain';

const base: Component = {
  componentId: 1, partNumber: 'P', description: 'D', category: 'C', manufacturer: 'M', distributor: 'X',
  country: 'FR', leadTimeDays: 30, unitPrice: 2, stockQty: 10, demandQty: 10, riskLevel: 'Low', status: 'Available',
};

describe('domain rules', () => {
  it('computes shortage and inventory value', () => {
    expect(shortageQty({ ...base, stockQty: 4, demandQty: 10 })).toBe(6);
    expect(shortageQty({ ...base, stockQty: 40, demandQty: 10 })).toBe(0);
    expect(inventoryValue({ ...base, unitPrice: 2.5, stockQty: 4 })).toBe(10);
  });

  it('flags supply risks with the documented rules', () => {
    expect(riskReasons(base)).toEqual([]);
    expect(riskReasons({ ...base, riskLevel: 'Critical', status: 'Delayed', stockQty: 1 })).toEqual(['risk', 'delayed', 'shortage']);
  });

  it('scores priority deterministically', () => {
    const c = { ...base, riskLevel: 'Critical', status: 'Delayed', stockQty: 0, demandQty: 10, leadTimeDays: 150 };
    expect(priorityScore(c)).toBe(95);
    expect(priorityBand(95)).toBe('P1');
    expect(priorityScore(base)).toBe(5);
    expect(priorityBand(5)).toBe('P3');
  });

  it('escapes CSV fields', () => {
    const csv = toCsv([{ ...base, description: 'Cap, 10 "µF"' }]);
    expect(csv.split('\r\n')[1]).toContain('"Cap, 10 ""µF"""');
  });
});

const t = vi.hoisted(() => ({ create: vi.fn(), select: vi.fn() }));
vi.mock('@/lib/rayfin-client', () => ({
  getRayfinClient: async () => ({ connectors: { components: { ComponentsPOC: t } } }),
}));

describe('createComponent ID strategy', () => {
  it('lets SQL assign the ID, then retries with MAX + 1 if rejected', async () => {
    const { createComponent } = await import('@/services/components.service');
    t.create.mockRejectedValueOnce(new Error('Cannot insert NULL into ComponentID')).mockResolvedValueOnce({ componentId: 41, partNumber: 'N' });
    t.select.mockReturnValue({ orderBy: () => ({ first: () => ({ execute: async () => [{ componentId: 40 }] }) }) });
    const input: Partial<Component> = { ...base };
    delete input.componentId;
    const created = await createComponent(input as Omit<Component, 'componentId'>);
    expect(t.create).toHaveBeenNthCalledWith(2, expect.objectContaining({ componentId: 41 }));
    expect(created.componentId).toBe(41);
  });
});

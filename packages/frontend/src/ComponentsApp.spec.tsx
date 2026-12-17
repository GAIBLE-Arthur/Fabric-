import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const { update } = vi.hoisted(() => ({
  update: vi.fn(async (_id: string, patch: object) => patch),
}));

vi.mock('@/services/components.service', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('@/services/components.service')>();
  return {
    ...actual,
    componentsApi: {
      list: async () => [
        {
          id: '1', partNumber: 'STM32F407VGT6', componentName: 'MCU ARM Cortex-M4',
          category: 'Microcontrôleurs', manufacturer: 'STMicroelectronics', supplier: 'Mouser',
          country: 'Suisse', leadTimeDays: 112, priceUSD: 12.45, stockQty: 180,
          reorderPoint: 250, riskLevel: 'High', status: 'On Order',
        },
        {
          id: '2', partNumber: 'RP2040', componentName: 'MCU double cœur',
          category: 'Microcontrôleurs', manufacturer: 'Raspberry Pi', supplier: 'RS Components',
          country: 'Royaume-Uni', leadTimeDays: 14, priceUSD: 0.8, stockQty: 3000,
          reorderPoint: 800, riskLevel: 'Low', status: 'Available',
        },
      ],
      create: vi.fn(),
      update,
      remove: vi.fn(),
    },
  };
});

import { ComponentsApp } from './ComponentsApp';

describe('ComponentsApp', () => {
  it('affiche les références et le nombre sous le seuil', async () => {
    render(<ComponentsApp />);
    expect(await screen.findByText('STM32F407VGT6')).toBeInTheDocument();
    expect(screen.getByText('RP2040')).toBeInTheDocument();
    expect(screen.getByText('Sous le seuil', { selector: 'dt' }).nextSibling).toHaveTextContent('1');
  });

  it('écrit le nouveau stock quand on clique sur +', async () => {
    render(<ComponentsApp />);
    fireEvent.click(await screen.findByLabelText('Ajouter 10 à STM32F407VGT6'));
    await waitFor(() => expect(update).toHaveBeenCalledWith('1', { stockQty: 190 }));
  });

  it('écrit le nouveau statut quand on le change', async () => {
    render(<ComponentsApp />);
    fireEvent.change(await screen.findByLabelText('Statut de RP2040'), {
      target: { value: 'Delayed' },
    });
    await waitFor(() => expect(update).toHaveBeenCalledWith('2', { status: 'Delayed' }));
  });
});

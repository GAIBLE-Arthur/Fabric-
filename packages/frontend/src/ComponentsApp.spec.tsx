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
  it('affiche les points de commande sur l\'accueil', async () => {
    render(<ComponentsApp />);
    expect(await screen.findByText('Points de commande')).toBeInTheDocument();
    expect(screen.getAllByText('STM32F407VGT6').length).toBeGreaterThan(0);
    expect(screen.getByText('1 sous le seuil')).toBeInTheDocument();
  });

  it('réceptionne une commande : stock + quantité proposée, statut disponible', async () => {
    render(<ComponentsApp />);
    fireEvent.click((await screen.findAllByRole('button', { name: 'Réceptionner' }))[0]);
    await waitFor(() =>
      expect(update).toHaveBeenCalledWith('1', { stockQty: 500, status: 'Available' })
    );
  });

  it('écrit le stock et le statut depuis l\'onglet Articles', async () => {
    render(<ComponentsApp />);
    fireEvent.click(await screen.findByRole('button', { name: 'Articles' }));
    fireEvent.click(screen.getAllByLabelText('Ajouter 100 à RP2040')[0]);
    await waitFor(() => expect(update).toHaveBeenCalledWith('2', { stockQty: 3100 }));
    fireEvent.change(screen.getAllByLabelText('Statut de RP2040')[0], { target: { value: 'Delayed' } });
    await waitFor(() => expect(update).toHaveBeenCalledWith('2', { status: 'Delayed' }));
  });
});

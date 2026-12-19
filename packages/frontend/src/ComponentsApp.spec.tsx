import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { Component } from '@/services/components.service';

const rows: Component[] = [
  {
    componentId: 1, partNumber: 'STM32F407VGT6', description: 'MCU Cortex-M4', category: 'MCU',
    manufacturer: 'STMicroelectronics', distributor: 'Mouser', country: 'Switzerland', leadTimeDays: 112,
    unitPrice: 12.45, stockQty: 180, demandQty: 325, riskLevel: 'High', status: 'Delayed',
  },
  {
    componentId: 2, partNumber: 'RP2040', description: 'Dual-core MCU', category: 'MCU',
    manufacturer: 'Raspberry Pi', distributor: 'RS Components', country: 'United Kingdom', leadTimeDays: 14,
    unitPrice: 0.8, stockQty: 3000, demandQty: 1000, riskLevel: 'Low', status: 'Available',
  },
];

const api = vi.hoisted(() => ({
  listComponents: vi.fn(),
  createComponent: vi.fn(),
  updateComponent: vi.fn(),
  deleteComponent: vi.fn(),
}));

vi.mock('@/services/components.service', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/services/components.service')>()),
  ...api,
}));

import { ComponentsApp } from './ComponentsApp';

beforeEach(() => {
  vi.clearAllMocks();
  api.listComponents.mockResolvedValue(rows.map((r) => ({ ...r })));
});

const openComponents = async () => {
  await screen.findByText('Total components');
  fireEvent.click(within(screen.getByRole('navigation', { name: 'Main' })).getByRole('button', { name: 'Components' }));
};

describe('ComponentsApp', () => {
  it('shows dashboard KPIs computed from the SQL rows', async () => {
    render(<ComponentsApp />);
    const total = await screen.findByText('Total components');
    expect(total.parentElement).toHaveTextContent('2');
    expect(screen.getByText('Total inventory value').parentElement).toHaveTextContent('$4,641');
  });

  it('shows an explicit error and no data when SQL cannot be read', async () => {
    api.listComponents.mockRejectedValue(new Error('Forbidden'));
    render(<ComponentsApp />);
    expect(await screen.findByText('Could not read dbo.Components')).toBeInTheDocument();
    expect(screen.queryByText('Total components')).not.toBeInTheDocument();
  });

  it('edits a component, runs the update and reloads from SQL', async () => {
    api.updateComponent.mockResolvedValue({ ...rows[1], stockQty: 2500 });
    render(<ComponentsApp />);
    await openComponents();
    fireEvent.click(screen.getAllByLabelText('Edit RP2040')[0]);
    fireEvent.change(screen.getByLabelText('Stock quantity'), { target: { value: '2500' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(api.updateComponent).toHaveBeenCalledWith(2, expect.objectContaining({ stockQty: 2500, partNumber: 'RP2040' })));
    await waitFor(() => expect(api.listComponents).toHaveBeenCalledTimes(2));
    expect(await screen.findByText('Component RP2040 saved to SQL.')).toBeInTheDocument();
  });

  it('blocks invalid input before writing', async () => {
    render(<ComponentsApp />);
    await openComponents();
    fireEvent.click(screen.getAllByLabelText('Edit RP2040')[0]);
    fireEvent.change(screen.getByLabelText('Unit price (USD)'), { target: { value: '-3' } });
    fireEvent.change(screen.getByLabelText('Part number'), { target: { value: 'STM32F407VGT6' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByText('This part number already exists.')).toBeInTheDocument();
    expect(screen.getByText('Unit price must be ≥ 0 with at most 4 decimals.')).toBeInTheDocument();
    expect(api.updateComponent).not.toHaveBeenCalled();
  });

  it('deletes only after explicit confirmation', async () => {
    api.deleteComponent.mockResolvedValue(undefined);
    render(<ComponentsApp />);
    await openComponents();
    fireEvent.click(screen.getAllByLabelText('Delete STM32F407VGT6')[0]);
    expect(api.deleteComponent).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Delete permanently' }));
    await waitFor(() => expect(api.deleteComponent).toHaveBeenCalledWith(1));
  });

  it('creates a component through the add form', async () => {
    api.createComponent.mockResolvedValue({ ...rows[1], componentId: 3, partNumber: 'TEST-001' });
    render(<ComponentsApp />);
    await openComponents();
    fireEvent.click(screen.getByRole('button', { name: /Add Component/ }));
    const dialog = within(screen.getByRole('dialog'));
    const set = (label: string, value: string) => fireEvent.change(dialog.getByLabelText(label), { target: { value } });
    set('Part number', 'TEST-001');
    set('Description', 'Test component');
    set('Category', 'MCU');
    set('Country', 'France');
    set('Manufacturer', 'Test Mfg');
    set('Distributor', 'Mouser');
    set('Lead time (days)', '30');
    set('Unit price (USD)', '1.2345');
    set('Stock quantity', '10');
    set('Demand quantity', '20');
    set('Risk level', 'Medium');
    set('Status', 'Available');
    fireEvent.click(screen.getByRole('button', { name: 'Create component' }));
    await waitFor(() =>
      expect(api.createComponent).toHaveBeenCalledWith(expect.objectContaining({ partNumber: 'TEST-001', unitPrice: 1.2345, demandQty: 20 }))
    );
  });
});

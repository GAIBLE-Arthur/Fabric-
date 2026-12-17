//-----------------------------------------------------------------------
// <copyright company="Microsoft Corporation">
//        Copyright (c) Microsoft Corporation.  All rights reserved.
//        Licensed under the MIT license. See LICENSE file in the project root for full license information.
// </copyright>
//-----------------------------------------------------------------------

import { render } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';

// No Fabric backend in this smoke test: the components list resolves empty.
vi.mock('@/services/components.service', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('@/services/components.service')>();
  return {
    ...actual,
    listComponents: async () => [],
    createComponent: vi.fn(),
    updateComponent: vi.fn(),
    deleteComponent: vi.fn(),
  };
});

import App from '@/App';

describe('App', () => {
  it('renders without throwing', () => {
    expect(() => render(<App />)).not.toThrow();
  });

  it('mounts content into the document', () => {
    render(<App />);
    expect(document.body).not.toBeEmptyDOMElement();
  });
});

import {
  isBelowReorder,
  type ComponentRow,
} from '@/services/components.service';

export const qty = new Intl.NumberFormat('fr-FR');
export const money = new Intl.NumberFormat('fr-FR', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});
export const money2 = new Intl.NumberFormat('fr-FR', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
export const unitPrice = new Intl.NumberFormat('fr-FR', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 4,
});

export const STATUS_TONE: Record<string, string> = {
  Available: 'bg-ok-soft text-ok',
  'On Order': 'bg-info-soft text-info',
  Delayed: 'bg-signal-soft text-signal',
  'End of Life': 'bg-muted text-muted-foreground',
};

export const isPending = (c: ComponentRow) => c.id.startsWith('pending-');

/** Pas d'ajustement du stock, proportionné au seuil de réappro. */
export function stepFor(c: ComponentRow) {
  if (c.reorderPoint >= 5000) return 1000;
  if (c.reorderPoint >= 500) return 100;
  if (c.reorderPoint >= 100) return 10;
  return 1;
}

/** Quantité proposée : remonter à deux fois le seuil, arrondi au pas. */
export function suggestedQty(c: ComponentRow) {
  const need = Math.max(c.reorderPoint * 2 - c.stockQty, 0);
  const step = stepFor(c);
  return Math.ceil(need / step) * step;
}

/** Couverture du stock par rapport au seuil. */
export function coverage(c: ComponentRow): 'rupture' | 'bas' | 'ok' {
  if (c.reorderPoint > 0 && c.stockQty < c.reorderPoint / 2) return 'rupture';
  if (isBelowReorder(c)) return 'bas';
  return 'ok';
}


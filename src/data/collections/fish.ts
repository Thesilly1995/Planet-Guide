import type { CollectionDef } from '@/data/types';

/**
 * Items worden aangevuld op basis van screenshots uit de game.
 * Let op: `id` van een item nooit meer wijzigen na release (voortgang hangt eraan).
 */
export const fishCollection: CollectionDef = {
  id: 'vissen',
  icon: '🐟',
  title: { nl: 'Vissen', en: 'Fish', es: 'Peces', pt: 'Peixes', fr: 'Poissons', de: 'Fische' },
  gradient: ['#6EB7FF', '#8C7BFF'],
  statuses: ['collected'],
  items: [],
};

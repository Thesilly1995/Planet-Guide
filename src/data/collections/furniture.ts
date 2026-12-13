import type { CollectionDef } from '@/data/types';

/**
 * Items worden aangevuld op basis van screenshots uit de game.
 * Let op: `id` van een item nooit meer wijzigen na release (voortgang hangt eraan).
 */
export const furnitureCollection: CollectionDef = {
  id: 'meubels',
  icon: '🛋️',
  title: { nl: 'Meubels', en: 'Furniture', es: 'Muebles', pt: 'Móveis', fr: 'Meubles', de: 'Möbel' },
  gradient: ['#FFB38A', '#FF8FA3'],
  statuses: ['owned'],
  items: [],
};

import type { CollectionDef } from '@/data/types';

/**
 * Items worden aangevuld op basis van screenshots uit de game.
 * Let op: `id` van een item nooit meer wijzigen na release (voortgang hangt eraan).
 */
export const seashoreCollection: CollectionDef = {
  id: 'zeekust',
  icon: '🐚',
  title: { nl: 'Zeekust', en: 'Seashore', es: 'Costa', pt: 'Litoral', fr: 'Bord de mer', de: 'Küste' },
  gradient: ['#8EC9FF', '#5CCBAF'],
  statuses: ['collected'],
  items: [],
};

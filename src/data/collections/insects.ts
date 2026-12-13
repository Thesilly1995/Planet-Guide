import type { CollectionDef } from '@/data/types';

/**
 * Items worden aangevuld op basis van screenshots uit de game.
 * Let op: `id` van een item nooit meer wijzigen na release (voortgang hangt eraan).
 */
export const insectsCollection: CollectionDef = {
  id: 'insecten',
  icon: '🦋',
  title: { nl: 'Insecten', en: 'Insects', es: 'Insectos', pt: 'Insetos', fr: 'Insectes', de: 'Insekten' },
  gradient: ['#7ED9A6', '#5CCBAF'],
  statuses: ['collected'],
  items: [],
};

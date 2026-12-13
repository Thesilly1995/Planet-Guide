import type { CollectionDef } from '@/data/types';

/**
 * Items worden aangevuld op basis van screenshots uit de game.
 * Let op: `id` van een item nooit meer wijzigen na release (voortgang hangt eraan).
 */
export const vignettesCollection: CollectionDef = {
  id: 'vignettes',
  icon: '🖼️',
  title: { nl: 'Vignettes', en: 'Vignettes', es: 'Viñetas', pt: 'Vinhetas', fr: 'Vignettes', de: 'Vignetten' },
  gradient: ['#A699FF', '#FF8FA3'],
  statuses: ['placed', 'completed'],
  items: [],
};

import type { CollectionDef } from '@/data/types';

/**
 * Items worden aangevuld op basis van screenshots uit de game.
 * Let op: `id` van een item nooit meer wijzigen na release (voortgang hangt eraan).
 */
export const woodStoneCollection: CollectionDef = {
  id: 'hout-steen',
  icon: '🪵',
  title: { nl: 'Hout & steen', en: 'Wood & stone', es: 'Madera y piedra', pt: 'Madeira e pedra', fr: 'Bois et pierre', de: 'Holz & Stein' },
  gradient: ['#C9A27E', '#8C8FA8'],
  subTabs: [
    { key: 'hout', label: { nl: 'Hout', en: 'Wood', es: 'Madera', pt: 'Madeira', fr: 'Bois', de: 'Holz' } },
    { key: 'steen', label: { nl: 'Steen', en: 'Stone', es: 'Piedra', pt: 'Pedra', fr: 'Pierre', de: 'Stein' } },
  ],
  statuses: ['collected'],
  items: [],
};

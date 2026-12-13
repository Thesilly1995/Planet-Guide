import type { CollectionDef } from '@/data/types';

/**
 * Items worden aangevuld op basis van screenshots uit de game.
 * Let op: `id` van een item nooit meer wijzigen na release (voortgang hangt eraan).
 */
export const cropsCollection: CollectionDef = {
  id: 'gewassen',
  icon: '🌻',
  title: { nl: 'Gewassen & bloemen', en: 'Crops & flowers', es: 'Cultivos y flores', pt: 'Plantações e flores', fr: 'Cultures et fleurs', de: 'Pflanzen & Blumen' },
  gradient: ['#FFD36E', '#7ED9A6'],
  subTabs: [
    { key: 'gewassen', label: { nl: 'Gewassen', en: 'Crops', es: 'Cultivos', pt: 'Plantações', fr: 'Cultures', de: 'Feldfrüchte' } },
    { key: 'wild', label: { nl: 'Wilde ingrediënten', en: 'Wild ingredients', es: 'Ingredientes silvestres', pt: 'Ingredientes selvagens', fr: 'Ingrédients sauvages', de: 'Wilde Zutaten' } },
    { key: 'bloemen', label: { nl: 'Bloemen', en: 'Flowers', es: 'Flores', pt: 'Flores', fr: 'Fleurs', de: 'Blumen' } },
  ],
  statuses: ['collected'],
  items: [],
};

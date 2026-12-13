import type { CollectionDef } from '@/data/types';

/**
 * Items worden aangevuld op basis van screenshots uit de game.
 * Let op: `id` van een item nooit meer wijzigen na release (voortgang hangt eraan).
 */
export const recipesCollection: CollectionDef = {
  id: 'recepten',
  icon: '🍳',
  title: { nl: 'Recepten', en: 'Recipes', es: 'Recetas', pt: 'Receitas', fr: 'Recettes', de: 'Rezepte' },
  gradient: ['#FFB38A', '#FFD36E'],
  statuses: ['cooked'],
  items: [],
};

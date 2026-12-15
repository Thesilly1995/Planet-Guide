import type { CollectionDef } from '@/data/types';

import { cropsCollection } from './crops';
import { fishCollection } from './fish';
import { furnitureCollection } from './furniture';
import { insectsCollection } from './insects';
import { materialsCollection } from './materials';
import { recipesCollection } from './recipes';
import { seashoreCollection } from './seashore';
import { vignettesCollection } from './vignettes';

/**
 * Alle collecties in weergavevolgorde. Vignettes en Recepten hebben een
 * eigen tab; de rest staat op het Collecties-tabblad.
 */
export const COLLECTIONS: CollectionDef[] = [
  fishCollection,
  insectsCollection,
  seashoreCollection,
  cropsCollection,
  materialsCollection,
  furnitureCollection,
  vignettesCollection,
  recipesCollection,
];

export const TAB_COLLECTION_IDS = new Set(['vignettes', 'recepten']);

export function getCollection(id: string): CollectionDef | undefined {
  return COLLECTIONS.find((c) => c.id === id);
}

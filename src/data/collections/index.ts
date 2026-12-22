import type { CollectionDef } from '@/data/types';

import { clothingCollection } from './clothing';
import { cropsCollection } from './crops';
import { fishCollection } from './fish';
import { furnitureCollection } from './furniture';
import { insectsCollection } from './insects';
import { materialsCollection } from './materials';
import { recipesCollection } from './recipes';
import { seashoreCollection } from './seashore';
import { vignettesCollection } from './vignettes';

/** Alle collecties in weergavevolgorde (zo staan ze ook als app-icoontjes op Home). */
export const COLLECTIONS: CollectionDef[] = [
  fishCollection,
  insectsCollection,
  seashoreCollection,
  cropsCollection,
  materialsCollection,
  furnitureCollection,
  clothingCollection,
  vignettesCollection,
  recipesCollection,
];

export function getCollection(id: string): CollectionDef | undefined {
  return COLLECTIONS.find((c) => c.id === id);
}

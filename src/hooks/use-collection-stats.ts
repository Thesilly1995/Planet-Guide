import { useMemo } from 'react';

import { COLLECTIONS } from '@/data/collections';
import type { CollectionDef } from '@/data/types';
import { countDone, useProgress } from '@/hooks/use-progress';

export interface CollectionStat {
  collection: CollectionDef;
  done: number;
  total: number;
}

/** Voortgang per collectie + totaal, voor Home en Profiel. */
export function useCollectionStats(): { stats: CollectionStat[]; done: number; total: number } {
  const { data } = useProgress();
  return useMemo(() => {
    const stats = COLLECTIONS.map((collection) => ({
      collection,
      done: countDone(
        data,
        collection.id,
        collection.items.map((i) => i.id),
        collection.statuses.length
      ),
      total: collection.items.length,
    }));
    return {
      stats,
      done: stats.reduce((sum, s) => sum + s.done, 0),
      total: stats.reduce((sum, s) => sum + s.total, 0),
    };
  }, [data]);
}

export function collectionHref(id: string) {
  if (id === 'vignettes') return '/vignettes' as const;
  if (id === 'recepten') return '/recepten' as const;
  return { pathname: '/collectie/[id]', params: { id } } as const;
}

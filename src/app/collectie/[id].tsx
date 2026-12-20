import { Redirect, useLocalSearchParams } from 'expo-router';

import { CollectionScreen } from '@/components/collection-screen';
import { COLLECTIONS, getCollection } from '@/data/collections';

export function generateStaticParams() {
  return COLLECTIONS.map((c) => ({ id: c.id }));
}

export default function CollectionRoute() {
  const { id, item } = useLocalSearchParams<{ id: string; item?: string }>();
  const collection = getCollection(id);
  if (!collection) return <Redirect href="/" />;
  return <CollectionScreen key={`${id}-${item ?? ''}`} collection={collection} showBack initialItemId={item} />;
}

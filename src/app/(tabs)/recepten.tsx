import { CollectionScreen } from '@/components/collection-screen';
import { recipesCollection } from '@/data/collections/recipes';

export default function RecipesTab() {
  return <CollectionScreen collection={recipesCollection} />;
}

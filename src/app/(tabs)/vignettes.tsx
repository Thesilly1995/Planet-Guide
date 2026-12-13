import { CollectionScreen } from '@/components/collection-screen';
import { vignettesCollection } from '@/data/collections/vignettes';

export default function VignettesTab() {
  return <CollectionScreen collection={vignettesCollection} />;
}

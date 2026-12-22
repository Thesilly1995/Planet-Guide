import { router, useLocalSearchParams } from 'expo-router';

import { CollectionScreen } from '@/components/collection-screen';
import { Segmented } from '@/components/segmented';
import { getCollection } from '@/data/collections';
import { useLanguage } from '@/hooks/use-language';
import { OMNIDEX_IDS, type OmnidexId } from '@/lib/omnidex';
import { tr } from '@/lib/localize';

/**
 * Omnidex → Wezens (besluit Silvana 2026-12-22): vissen, insecten en kustwezens op één scherm,
 * met bovenin 3 knoppen om te wisselen. Elke knop toont het gewone collectiescherm.
 */
export default function OmnidexScreen() {
  const { language, t } = useLanguage();
  const params = useLocalSearchParams<{ tab?: string; item?: string }>();
  const tab: OmnidexId = OMNIDEX_IDS.includes(params.tab as OmnidexId) ? (params.tab as OmnidexId) : OMNIDEX_IDS[0];
  const collection = getCollection(tab)!;

  const options = OMNIDEX_IDS.map((id) => {
    const c = getCollection(id)!;
    return { key: id, label: `${c.icon} ${tr(c.shortTitle ?? c.title, language)}` };
  });

  return (
    <CollectionScreen
      key={`${tab}-${params.item ?? ''}`}
      collection={collection}
      showBack
      initialItemId={params.item}
      title={t.omnidex.categories.creatures}
      switcher={
        <Segmented<OmnidexId> options={options} value={tab} onChange={(id) => router.setParams({ tab: id, item: undefined })} onDark />
      }
    />
  );
}

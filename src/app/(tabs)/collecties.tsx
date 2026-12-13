import { ScrollView, View } from 'react-native';

import { CollectionRow } from '@/components/collection-row';
import { DisclaimerBox } from '@/components/disclaimer-box';
import { ScreenHeader } from '@/components/screen-header';
import { useColors } from '@/constants/colors';
import { TAB_COLLECTION_IDS } from '@/data/collections';
import { useBottomSpace } from '@/hooks/use-bottom-space';
import { useCollectionStats } from '@/hooks/use-collection-stats';
import { useLanguage } from '@/hooks/use-language';

export default function CollectionsTab() {
  const colors = useColors();
  const { t } = useLanguage();
  const { stats } = useCollectionStats();
  const bottomSpace = useBottomSpace();
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScreenHeader gradient={['#8C7BFF', '#5CCBAF']} icon="🗂️" title={t.collections.title} subtitle={t.collections.subtitle} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: bottomSpace }}>
        {stats
          .filter((s) => !TAB_COLLECTION_IDS.has(s.collection.id))
          .map((s) => (
            <CollectionRow key={s.collection.id} stat={s} />
          ))}
        <View style={{ marginTop: 8 }}>
          <DisclaimerBox text={t.disclaimer} />
        </View>
      </ScrollView>
    </View>
  );
}

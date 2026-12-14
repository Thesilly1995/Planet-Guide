import { Link } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ProgressBar } from '@/components/progress-bar';
import { type ThemeColors, useColors } from '@/constants/colors';
import { collectionHref, type CollectionStat } from '@/hooks/use-collection-stats';
import { useLanguage } from '@/hooks/use-language';
import { tr } from '@/lib/localize';

export function CollectionRow({ stat }: { stat: CollectionStat }) {
  const colors = useColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { language, t } = useLanguage();
  const { collection, done, total } = stat;
  return (
    <Link href={collectionHref(collection.id)} asChild>
      <Pressable style={styles.row}>
        <View style={[styles.icon, { backgroundColor: collection.gradient[0] }]}>
          <Text style={styles.iconText}>{collection.icon}</Text>
        </View>
        <View style={styles.body}>
          <View style={styles.titleRow}>
            <Text style={styles.title} numberOfLines={1}>
              {tr(collection.title, language)}
            </Text>
            <Text style={styles.count}>{t.collections.progress(done, total)}</Text>
          </View>
          <ProgressBar value={done} total={total} color={collection.gradient[1]} />
        </View>
        <Text style={styles.chevron}>›</Text>
      </Pressable>
    </Link>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: c.card, borderRadius: 18, borderWidth: 1, borderColor: c.line, padding: 12 },
    icon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
    iconText: { fontSize: 22 },
    body: { flex: 1, gap: 6 },
    titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 },
    title: { flex: 1, fontSize: 15, fontWeight: '700', color: c.ink },
    count: { fontSize: 12, fontWeight: '700', color: c.inkSoft },
    chevron: { fontSize: 22, color: c.inkSoft },
  });
}

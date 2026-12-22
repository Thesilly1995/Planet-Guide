import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ScreenHeader } from '@/components/screen-header';
import { type ThemeColors, useColors, useGradientFor } from '@/constants/colors';
import { useBottomSpace } from '@/hooks/use-bottom-space';
import { useCollectionStats } from '@/hooks/use-collection-stats';
import { useLanguage } from '@/hooks/use-language';
import { categoryHref, OMNIDEX_CATEGORIES } from '@/lib/omnidex';

/**
 * Omnidex-overzicht (besluit Silvana 2026-12-22): kaarten voor Wezens, Planten, Gerechten, Meubels,
 * Kleding (komt binnenkort) en Diversen, elk met voortgang. Bovenin het totaal.
 */
export default function OmnidexOverview() {
  const colors = useColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { t } = useLanguage();
  const bottomSpace = useBottomSpace();
  const gradientFor = useGradientFor();
  const { stats } = useCollectionStats();

  const cards = OMNIDEX_CATEGORIES.map((cat) => {
    const own = stats.filter((s) => cat.collections.includes(s.collection.id));
    return { cat, done: own.reduce((n, s) => n + s.done, 0), total: own.reduce((n, s) => n + s.total, 0), href: categoryHref(cat) };
  });
  const done = cards.reduce((n, c) => n + c.done, 0);
  const total = cards.reduce((n, c) => n + c.total, 0);

  return (
    <View style={styles.screen}>
      <ScreenHeader gradient={['#7ED9C0', '#8C7BFF']} icon="📖" title={t.omnidex.title} subtitle={t.omnidex.found(done, total)} showBack />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottomSpace }]}>
        <View style={styles.grid}>
          {cards.map(({ cat, done: d, total: tot, href }) => (
            <View key={cat.key} style={styles.cell}>
              <Pressable
                onPress={() => href && router.push(href)}
                disabled={!href}
                accessibilityRole="button"
                accessibilityLabel={t.omnidex.categories[cat.key]}
                style={({ pressed }) => [pressed && { opacity: 0.8, transform: [{ scale: 0.98 }] }]}>
                <LinearGradient colors={gradientFor(cat.gradient)} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
                  <Text style={styles.cardTitle} numberOfLines={2}>
                    {t.omnidex.categories[cat.key]}
                  </Text>
                  <Text style={styles.cardCount}>{href ? t.omnidex.of(d, tot) : t.omnidex.comingSoon}</Text>
                  <Text style={styles.cardEmoji}>{cat.emoji}</Text>
                  {href ? (
                    <View style={styles.bar}>
                      <View style={[styles.barFill, { width: `${tot > 0 ? (d / tot) * 100 : 0}%` }]} />
                    </View>
                  ) : null}
                </LinearGradient>
              </Pressable>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.bg },
    content: { padding: 16 },
    grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -6, rowGap: 12 },
    cell: { width: '50%', paddingHorizontal: 6 },
    card: { borderRadius: 24, padding: 16, aspectRatio: 1.05, overflow: 'hidden' },
    cardTitle: { fontSize: 19, fontWeight: '800', color: '#2E2A4F' },
    cardCount: { fontSize: 14, fontWeight: '700', color: 'rgba(46,42,79,0.75)', marginTop: 2 },
    cardEmoji: { position: 'absolute', right: 12, bottom: 18, fontSize: 64 },
    bar: {
      position: 'absolute',
      left: 16,
      bottom: 16,
      width: '35%',
      height: 8,
      borderRadius: 4,
      backgroundColor: 'rgba(255,255,255,0.45)',
      overflow: 'hidden',
    },
    barFill: { height: '100%', borderRadius: 4, backgroundColor: '#2E2A4F' },
  });
}

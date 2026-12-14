import Constants from 'expo-constants';
import { Link, router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/card';
import { CollectionRow } from '@/components/collection-row';
import { DisclaimerBox } from '@/components/disclaimer-box';
import { PremiumLock } from '@/components/premium-lock';
import { ProgressBar } from '@/components/progress-bar';
import { ScreenHeader } from '@/components/screen-header';
import { type ThemeColors, useColors } from '@/constants/colors';
import { useBottomSpace } from '@/hooks/use-bottom-space';
import { useCodes } from '@/hooks/use-codes';
import { useCollectionStats } from '@/hooks/use-collection-stats';
import { useLanguage } from '@/hooks/use-language';
import { usePremium } from '@/hooks/use-premium';
import { tr } from '@/lib/localize';
import { isEventActive, isNewerVersion, useRemoteContent } from '@/lib/remote-content';

const HEADER_PLANET = require('@/assets/images/header-planet.png');

export default function HomeTab() {
  const colors = useColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { language, t } = useLanguage();
  const remote = useRemoteContent();
  const { stats, done, total } = useCollectionStats();
  const bottomSpace = useBottomSpace();
  const { codes, open } = useCodes();
  const { premium } = usePremium();
  const appVersion = Constants.expoConfig?.version ?? '1.0.0';
  const updateAvailable = isNewerVersion(remote.latestVersion, appVersion);

  const events = remote.events.filter((e) => isEventActive(e));
  const formatDate = (iso: string) => new Date(iso).toLocaleDateString(language, { day: 'numeric', month: 'long' });

  // Op Home de drie collecties waar je het verst mee bent (of de eerste drie).
  const topStats = [...stats].sort((a, b) => b.done - a.done).slice(0, 3);

  return (
    <View style={styles.screen}>
      <ScreenHeader gradient={['#8C7BFF', '#FFB38A']} iconImage={HEADER_PLANET} title={t.home.welcome} subtitle={t.home.subtitle} />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottomSpace }]}>
        {updateAvailable ? (
          <Card title={`⬆️ ${t.home.updateTitle}`}>
            <Text style={styles.body}>{t.home.updateAvailable(remote.latestVersion!)}</Text>
          </Card>
        ) : null}
        {remote.announcement ? (
          <Card title={`📣 ${t.home.announcement}`}>
            <Text style={styles.body}>{tr(remote.announcement, language)}</Text>
          </Card>
        ) : null}

        <Card title={`🎉 ${t.home.events}`}>
          {events.length === 0 ? (
            <Text style={styles.muted}>{t.home.noEvents}</Text>
          ) : (
            events.map((e) => (
              <View key={e.id} style={styles.listItem}>
                <Text style={styles.itemTitle}>
                  {e.emoji ? `${e.emoji} ` : ''}
                  {tr(e.title, language)}
                  {e.end ? <Text style={styles.muted}>{`  ·  ${t.home.until(formatDate(e.end))}`}</Text> : null}
                </Text>
                {e.description ? <Text style={styles.body}>{tr(e.description, language)}</Text> : null}
              </View>
            ))
          )}
        </Card>

        <Pressable onPress={() => router.push('/codes')} accessibilityRole="button" accessibilityLabel={t.codes.open}>
          <Card title={`🎁 ${t.home.codes}`}>
            <Text style={styles.body}>{codes.length === 0 ? t.home.noCodes : t.codes.summary(open, codes.length)}</Text>
            <Text style={styles.link}>{t.codes.open}</Text>
          </Card>
        </Pressable>

        {premium ? (
          <Card title={`📈 ${t.home.progress}`}>
            <View style={styles.overallRow}>
              <Text style={styles.overallNumber}>{t.collections.progress(done, total)}</Text>
              <Link href="/collecties" style={styles.link}>
                {t.home.seeAll}
              </Link>
            </View>
            <ProgressBar value={done} total={total} />
          </Card>
        ) : (
          <PremiumLock title={`📈 ${t.home.progress}`} text={t.premium.lockedProgress} />
        )}

        {topStats.map((s) => (
          <CollectionRow key={s.collection.id} stat={s} />
        ))}

        <DisclaimerBox text={t.disclaimer} />
      </ScrollView>
    </View>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.bg },
    content: { padding: 16, gap: 12 },
    body: { fontSize: 14, color: c.ink, lineHeight: 20 },
    muted: { fontSize: 13, color: c.inkSoft, fontWeight: '400' },
    listItem: { gap: 2 },
    itemTitle: { fontSize: 15, fontWeight: '700', color: c.ink },
    overallRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
    overallNumber: { fontSize: 22, fontWeight: '800', color: c.ink },
    link: { color: c.accentDark, fontWeight: '700', fontSize: 13 },
  });
}

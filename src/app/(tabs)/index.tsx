import Constants from 'expo-constants';
import * as Clipboard from 'expo-clipboard';
import { Link } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/card';
import { CollectionRow } from '@/components/collection-row';
import { DisclaimerBox } from '@/components/disclaimer-box';
import { PremiumLock } from '@/components/premium-lock';
import { ProgressBar } from '@/components/progress-bar';
import { ScreenHeader } from '@/components/screen-header';
import { type ThemeColors, useColors } from '@/constants/colors';
import { useBottomSpace } from '@/hooks/use-bottom-space';
import { useCollectionStats } from '@/hooks/use-collection-stats';
import { useLanguage } from '@/hooks/use-language';
import { usePremium } from '@/hooks/use-premium';
import { useProgress } from '@/hooks/use-progress';
import { tr } from '@/lib/localize';
import { isCodeActive, isEventActive, isNewerVersion, useRemoteContent } from '@/lib/remote-content';

const CODES_KEY = 'codes';

export default function HomeTab() {
  const colors = useColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { language, t } = useLanguage();
  const remote = useRemoteContent();
  const { stats, done, total } = useCollectionStats();
  const bottomSpace = useBottomSpace();
  const [copied, setCopied] = useState<string | null>(null);
  const { getStatus, setStatus } = useProgress();
  const { premium } = usePremium();
  const appVersion = Constants.expoConfig?.version ?? '1.0.0';
  const updateAvailable = isNewerVersion(remote.latestVersion, appVersion);

  /** Afgevinkte (ingewisselde) codes staan in de voortgang onder sleutel `codes` → ook via Cloud Save. */
  const isRedeemed = (code: string) => getStatus(CODES_KEY, code) > 0;
  const toggleRedeemed = (code: string) => setStatus(CODES_KEY, code, isRedeemed(code) ? 0 : 1);

  const events = remote.events.filter((e) => isEventActive(e));
  // Nog niet ingewisselde codes bovenaan.
  const codes = remote.codes.filter((c) => isCodeActive(c)).sort((a, b) => Number(isRedeemed(a.code)) - Number(isRedeemed(b.code)));
  const formatDate = (iso: string) => new Date(iso).toLocaleDateString(language, { day: 'numeric', month: 'long' });

  const copy = async (code: string) => {
    await Clipboard.setStringAsync(code);
    setCopied(code);
    setTimeout(() => setCopied((c) => (c === code ? null : c)), 1500);
  };

  // Op Home de drie collecties waar je het verst mee bent (of de eerste drie).
  const topStats = [...stats].sort((a, b) => b.done - a.done).slice(0, 3);

  return (
    <View style={styles.screen}>
      <ScreenHeader gradient={['#8C7BFF', '#FFB38A']} icon="🪐" title={t.appName} subtitle={t.home.subtitle} />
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

        <Card title={`🎁 ${t.home.codes}`}>
          {codes.length === 0 ? (
            <Text style={styles.muted}>{t.home.noCodes}</Text>
          ) : (
            codes.map((c) => (
              <View key={c.code} style={[styles.codeRow, isRedeemed(c.code) && styles.codeRowDone]}>
                <Pressable
                  onPress={() => toggleRedeemed(c.code)}
                  hitSlop={8}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: isRedeemed(c.code) }}
                  accessibilityLabel={`${c.code}: ${t.home.redeemed}`}
                  style={[styles.check, isRedeemed(c.code) && styles.checkOn]}>
                  {isRedeemed(c.code) ? <Text style={styles.checkMark}>✓</Text> : null}
                </Pressable>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.code, isRedeemed(c.code) && styles.codeDone]} selectable>
                    {c.code}
                  </Text>
                  {c.reward || c.expires || isRedeemed(c.code) ? (
                    <Text style={styles.muted}>
                      {[
                        isRedeemed(c.code) ? `✓ ${t.home.redeemed}` : null,
                        c.reward ? tr(c.reward, language) : null,
                        c.expires ? t.home.expires(formatDate(c.expires)) : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </Text>
                  ) : null}
                </View>
                <Pressable style={styles.copyButton} onPress={() => copy(c.code)}>
                  <Text style={styles.copyText}>{copied === c.code ? t.home.copied : t.home.copy}</Text>
                </Pressable>
              </View>
            ))
          )}
        </Card>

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
    codeRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    codeRowDone: { opacity: 0.55 },
    check: { width: 24, height: 24, borderRadius: 7, borderWidth: 2, borderColor: c.line, alignItems: 'center', justifyContent: 'center' },
    checkOn: { backgroundColor: c.mint, borderColor: c.mint },
    checkMark: { color: '#FFFFFF', fontWeight: '900', fontSize: 14 },
    codeDone: { textDecorationLine: 'line-through' },
    code: { fontSize: 16, fontWeight: '800', color: c.ink, letterSpacing: 1 },
    copyButton: { backgroundColor: c.accent, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
    copyText: { color: '#FFFFFF', fontWeight: '700', fontSize: 12 },
    overallRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
    overallNumber: { fontSize: 22, fontWeight: '800', color: c.ink },
    link: { color: c.accentDark, fontWeight: '700', fontSize: 13 },
  });
}

import Constants from 'expo-constants';
import { type Href, Link, router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BirthdayCalendar } from '@/components/birthday-calendar';
import { Card } from '@/components/card';
import { NEIGHBOURS } from '@/data/neighbours';
import { formatBirthday, upcomingBirthdays } from '@/lib/birthdays';
import { DisclaimerBox } from '@/components/disclaimer-box';
import { ProgressBar } from '@/components/progress-bar';
import { ScreenHeader } from '@/components/screen-header';
import { type ThemeColors, useColors } from '@/constants/colors';
import { useBottomSpace } from '@/hooks/use-bottom-space';
import { useCodes } from '@/hooks/use-codes';
import { useCollectionStats } from '@/hooks/use-collection-stats';
import { useLanguage } from '@/hooks/use-language';
import { usePremium } from '@/hooks/use-premium';
import { tr } from '@/lib/localize';
import { isNewerVersion, useRemoteContent } from '@/lib/remote-content';

const HEADER_PLANET = require('@/assets/images/header-planet.png');

export default function HomeTab() {
  const colors = useColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { language, t } = useLanguage();
  const remote = useRemoteContent();
  const { done, total } = useCollectionStats();
  const bottomSpace = useBottomSpace();
  const { codes, open } = useCodes();
  const { premium } = usePremium();
  const appVersion = Constants.expoConfig?.version ?? '1.0.0';
  const updateAvailable = isNewerVersion(remote.latestVersion, appVersion);

  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  // Premium-blok: zonder Premium leidt elke rij naar het Premium-scherm.
  const features = [
    { key: 'breeding', icon: '🌸', title: t.breeding.title, text: t.premium.featBreeding, href: '/kweken' },
    { key: 'cloud', icon: '☁️', title: t.account.title, text: t.premium.featCloud, href: '/account' },
    { key: 'notifications', icon: '🔔', title: t.notifications.title, text: t.premium.featNotifications, href: '/meldingen' },
    {
      key: 'progress',
      icon: '📈',
      title: t.premium.featProgress,
      text: premium ? `${t.collections.progress(done, total)} · ${pct}%` : t.premium.featProgressText,
      href: '/collecties',
    },
  ];

  const birthdays = upcomingBirthdays(NEIGHBOURS);
  const birthdaysToday = birthdays.filter((b) => b.days === 0);
  const nextBirthday = birthdays[0];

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

        {/* Events-kaart weggehaald (besluit Silvana 2026-12-15); remote-content kan nog wel events bevatten. */}
        <Card title={`🏡 ${t.home.neighbours}`}>
          <Text style={styles.body}>
            {birthdaysToday.length > 0
              ? t.neighbours.todayBirthday(birthdaysToday.map((b) => b.neighbour.name).join(', '))
              : t.neighbours.nextBirthday(
                  nextBirthday.neighbour.name,
                  `${formatBirthday(language, nextBirthday.neighbour.birthday)} · ${
                    nextBirthday.days === 1 ? t.neighbours.tomorrow : t.neighbours.inDays(nextBirthday.days)
                  }`
                )}
          </Text>
          <View style={styles.calendar}>
            <BirthdayCalendar />
          </View>
          <Pressable onPress={() => router.push('/buren')} accessibilityRole="button" hitSlop={6}>
            <Text style={styles.link}>{t.neighbours.open}</Text>
          </Pressable>
        </Card>

        <Pressable onPress={() => router.push('/codes')} accessibilityRole="button" accessibilityLabel={t.codes.open}>
          <Card title={`🎁 ${t.home.codes}`}>
            <Text style={styles.body}>{codes.length === 0 ? t.home.noCodes : t.codes.summary(open, codes.length)}</Text>
            <Text style={styles.link}>{t.codes.open}</Text>
          </Card>
        </Pressable>

        <Text style={styles.section}>{`✨ ${t.premium.section}`}</Text>
        <Card style={styles.featureCard}>
          {features.map((f, i) => (
            <Pressable
              key={f.key}
              onPress={() => router.push((premium ? f.href : '/premium') as Href)}
              accessibilityRole="button"
              accessibilityLabel={f.title}
              style={[styles.featureRow, i > 0 && styles.featureDivider]}>
              <View style={styles.featureIcon}>
                <Text style={styles.featureEmoji}>{f.icon}</Text>
              </View>
              <View style={styles.featureText}>
                <Text style={styles.itemTitle}>{f.title}</Text>
                <Text style={styles.muted}>{f.text}</Text>
                {f.key === 'progress' && premium ? (
                  <View style={styles.featureProgress}>
                    <ProgressBar value={done} total={total} />
                  </View>
                ) : null}
              </View>
              {premium ? <Text style={styles.chevron}>›</Text> : <Text style={styles.lock}>🔒</Text>}
            </Pressable>
          ))}
          {!premium ? (
            <Link href="/premium" style={[styles.link, styles.unlock]}>
              {t.premium.unlock}
            </Link>
          ) : null}
        </Card>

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
    section: { fontSize: 13, fontWeight: '800', color: c.inkSoft, textTransform: 'uppercase', marginTop: 8, marginLeft: 4 },
    featureCard: { gap: 0, paddingVertical: 6 },
    featureRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
    featureDivider: { borderTopWidth: 1, borderTopColor: c.line },
    featureIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: c.iconBg, alignItems: 'center', justifyContent: 'center' },
    featureEmoji: { fontSize: 20 },
    featureText: { flex: 1, gap: 2 },
    featureProgress: { marginTop: 6 },
    chevron: { fontSize: 22, color: c.inkSoft, fontWeight: '600' },
    lock: { fontSize: 15, opacity: 0.7 },
    unlock: { paddingTop: 4, paddingBottom: 10 },
    calendar: { marginTop: 12 },
    link: { color: c.accentDark, fontWeight: '700', fontSize: 13 },
  });
}

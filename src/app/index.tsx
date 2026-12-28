import { type Href, router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { DisclaimerBox } from '@/components/disclaimer-box';
import { MarketBar } from '@/components/market-bar';
import { ScreenHeader } from '@/components/screen-header';
import { type ThemeColors, useColors, useGradientFor } from '@/constants/colors';
import { COLLECTIONS } from '@/data/collections';
import { NEIGHBOURS } from '@/data/neighbours';
import { useBottomSpace } from '@/hooks/use-bottom-space';
import { useLanguage } from '@/hooks/use-language';
import { usePremium } from '@/hooks/use-premium';
import { formatBirthday, upcomingBirthdays } from '@/lib/birthdays';
import { tr } from '@/lib/localize';
import { OMNIDEX_COLLECTION_IDS } from '@/lib/omnidex';

const HEADER_PLANET = require('@/assets/images/header-planet.png');

/** 4 app-icoontjes naast elkaar; breedte in procenten (werkt ook bij de statische web-export). */
const TILE_WIDTH = '25%';

interface AppTile {
  key: string;
  label: string;
  emoji: string;
  gradient: [string, string];
  href: Href;
  /** Toon een slotje zonder Premium (het scherm zelf legt uit wat Premium geeft). */
  premiumOnly?: boolean;
  badge?: string;
}

/**
 * Home als "telefoonscherm" met app-icoontjes (besluit Silvana 2026-12-20, geen tabbalk meer).
 * Bovenaan de volgende verjaardag van een buur. Iconen: emoji op een kleurverloop — zo laten
 * (besluit Silvana 2026-12-21); eigen afbeeldingen komen alleen voor de items.
 */
export default function HomeScreen() {
  const colors = useColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { language, t } = useLanguage();
  const { premium } = usePremium();
  const gradientFor = useGradientFor();
  const bottomSpace = useBottomSpace();

  const birthdays = upcomingBirthdays(NEIGHBOURS);
  const birthdaysToday = birthdays.filter((b) => b.days === 0);
  const next = birthdays[0];

  const apps: AppTile[] = [
    { key: 'omnidex', label: t.omnidex.title, emoji: '📖', gradient: ['#7ED9C0', '#8C7BFF'], href: '/omnidex' },
    // Wezens, planten, gerechten, meubels en materialen zitten in de Omnidex (besluit Silvana 2026-12-22).
    ...COLLECTIONS.filter((c) => !OMNIDEX_COLLECTION_IDS.includes(c.id)).map((c) => ({
      key: c.id,
      label: tr(c.shortTitle ?? c.title, language),
      emoji: c.icon,
      gradient: c.gradient,
      href: { pathname: '/collectie/[id]', params: { id: c.id } } as Href,
    })),
    {
      key: 'buren',
      label: t.neighbours.title,
      emoji: '🏡',
      gradient: ['#5CCBAF', '#8EC9FF'],
      href: '/buren',
      badge: birthdaysToday.length > 0 ? '🎂' : undefined,
    },
    { key: 'markt', label: t.market.title, emoji: '💰', gradient: ['#7ED9A6', '#FFD36E'], href: '/markt' },
    { key: 'handel', label: t.trading.title, emoji: '🤝', gradient: ['#FFB38A', '#A699FF'], href: '/handel' },
    { key: 'codes', label: t.codes.title, emoji: '🎁', gradient: ['#FFB38A', '#FF8FA3'], href: '/codes' },
    { key: 'kweken', label: t.breeding.title, emoji: '🌸', gradient: ['#FFD36E', '#7ED9A6'], href: '/kweken', premiumOnly: true },
    { key: 'meldingen', label: t.notifications.short, emoji: '🔔', gradient: ['#FFD36E', '#FFB38A'], href: '/meldingen' },
    { key: 'cloud', label: t.account.title, emoji: '☁️', gradient: ['#8EC9FF', '#A699FF'], href: '/account', premiumOnly: true },
    { key: 'feedback', label: t.feedback.title, emoji: '💬', gradient: ['#A699FF', '#6EB7FF'], href: '/feedback' },
    { key: 'premium', label: t.premium.title, emoji: '✨', gradient: ['#8C7BFF', '#FFB38A'], href: '/premium' },
  ];

  return (
    <View style={styles.screen}>
      <ScreenHeader gradient={['#8C7BFF', '#FFB38A']} iconImage={HEADER_PLANET} title={t.home.welcome} subtitle={t.home.subtitle} />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottomSpace }]}>
        <Pressable
          onPress={() => router.push('/buren')}
          style={styles.birthday}
          accessibilityRole="button"
          accessibilityLabel={t.neighbours.open}>
          <Text style={styles.birthdayText} numberOfLines={2}>
            {birthdaysToday.length > 0
              ? t.neighbours.todayBirthday(birthdaysToday.map((b) => b.neighbour.name).join(', '))
              : t.neighbours.nextBirthday(
                  next.neighbour.name,
                  `${formatBirthday(language, next.neighbour.birthday)} · ${next.days === 1 ? t.neighbours.tomorrow : t.neighbours.inDays(next.days)}`
                )}
          </Text>
          <Text style={styles.chevron}>›</Text>
        </Pressable>

        <MarketBar />

        <View style={styles.grid}>
          {apps.map((app) => (
            <Pressable
              key={app.key}
              onPress={() => router.push(app.href)}
              style={({ pressed }) => [styles.tile, pressed && styles.tilePressed]}
              accessibilityRole="button"
              accessibilityLabel={app.label}>
              <LinearGradient colors={gradientFor(app.gradient)} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.icon}>
                <Text style={styles.emoji}>{app.emoji}</Text>
              </LinearGradient>
              {app.premiumOnly && !premium ? <Text style={styles.lock}>🔒</Text> : null}
              {app.badge ? (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{app.badge}</Text>
                </View>
              ) : null}
              <Text style={styles.label} numberOfLines={2}>
                {app.label}
              </Text>
            </Pressable>
          ))}
        </View>

        <DisclaimerBox text={t.disclaimer} />
      </ScrollView>
    </View>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.bg },
    content: { padding: 16, gap: 16 },
    birthday: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      backgroundColor: c.card,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: c.line,
      paddingHorizontal: 16,
      paddingVertical: 14,
    },
    birthdayText: { flex: 1, fontSize: 15, fontWeight: '700', color: c.ink, lineHeight: 21 },
    chevron: { fontSize: 22, color: c.inkSoft, fontWeight: '600' },
    grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 16, marginHorizontal: -4 },
    tile: { width: TILE_WIDTH, paddingHorizontal: 4, alignItems: 'center', gap: 6 },
    tilePressed: { opacity: 0.7, transform: [{ scale: 0.96 }] },
    icon: {
      width: '100%',
      aspectRatio: 1,
      maxWidth: 96,
      borderRadius: 22,
      alignItems: 'center',
      justifyContent: 'center',
      shadowColor: '#2E2A4F',
      shadowOpacity: 0.12,
      shadowRadius: 6,
      shadowOffset: { width: 0, height: 3 },
      elevation: 3,
    },
    emoji: { fontSize: 34, textAlign: 'center' },
    lock: { position: 'absolute', top: -4, right: 0, fontSize: 15 },
    badge: {
      position: 'absolute',
      top: -6,
      right: 0,
      backgroundColor: c.danger,
      borderRadius: 12,
      minWidth: 24,
      height: 24,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 4,
    },
    badgeText: { fontSize: 13 },
    label: { fontSize: 12, fontWeight: '700', color: c.ink, textAlign: 'center', lineHeight: 15 },
  });
}

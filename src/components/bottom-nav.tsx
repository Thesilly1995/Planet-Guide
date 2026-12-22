import { type Href, router, usePathname } from 'expo-router';
import { useMemo } from 'react';
import { Image, type ImageSourcePropType, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { type ThemeColors, useColors } from '@/constants/colors';
import { useLanguage } from '@/hooks/use-language';

const HEADER_PLANET = require('@/assets/images/header-planet.png');

/**
 * Vaste balk onderin met 3 knoppen (besluit Silvana 2026-12-20): links Zoeken, midden Home,
 * rechts Profiel. Staat onder elk scherm (zie `_layout.tsx`).
 */
export function BottomNav() {
  const colors = useColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const { t } = useLanguage();

  const go = (href: '/' | '/zoeken' | '/profiel') => {
    if (pathname === href) return;
    // Home is de basis: terug naar Home leegt de stapel, zodat "terug" niet eindeloos doorloopt.
    if (href === '/') {
      if (router.canDismiss()) router.dismissAll();
      else router.replace('/');
      return;
    }
    router.push(href as Href);
  };

  const side = (href: '/zoeken' | '/profiel', emoji: string | ImageSourcePropType, label: string) => {
    const active = pathname === href;
    return (
      <Pressable
        onPress={() => go(href)}
        style={styles.side}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ selected: active }}>
        {typeof emoji === 'string' ? (
          <Text style={[styles.sideEmoji, !active && styles.dim]}>{emoji}</Text>
        ) : (
          <Image source={emoji} style={[styles.sideImage, !active && styles.dim]} accessibilityIgnoresInvertColors />
        )}
        <Text style={[styles.sideLabel, active && styles.sideLabelActive]}>{label}</Text>
      </Pressable>
    );
  };

  const homeActive = pathname === '/';
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      {side('/zoeken', '🔍', t.tabs.search)}
      <Pressable
        onPress={() => go('/')}
        style={styles.homeWrap}
        accessibilityRole="button"
        accessibilityLabel={t.tabs.home}
        accessibilityState={{ selected: homeActive }}>
        <View style={[styles.home, homeActive && styles.homeActive]}>
          <Text style={styles.homeEmoji}>🏠</Text>
        </View>
        <Text style={[styles.sideLabel, homeActive && styles.sideLabelActive]}>{t.tabs.home}</Text>
      </Pressable>
      {side('/profiel', HEADER_PLANET, t.tabs.profile)}
    </View>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    bar: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      justifyContent: 'space-around',
      backgroundColor: c.card,
      borderTopWidth: 1,
      borderTopColor: c.line,
      paddingTop: 6,
      paddingHorizontal: 12,
    },
    side: { flex: 1, alignItems: 'center', gap: 2, paddingVertical: 4 },
    sideEmoji: { fontSize: 24 },
    sideImage: { width: 30, height: 30 },
    dim: { opacity: 0.6 },
    sideLabel: { fontSize: 11, fontWeight: '700', color: c.inkSoft },
    sideLabelActive: { color: c.accentDark },
    homeWrap: { flex: 1, alignItems: 'center', gap: 2 },
    home: {
      width: 58,
      height: 58,
      borderRadius: 29,
      marginTop: -24,
      backgroundColor: c.iconBg,
      borderWidth: 4,
      borderColor: c.card,
      alignItems: 'center',
      justifyContent: 'center',
      shadowColor: '#2E2A4F',
      shadowOpacity: 0.15,
      shadowRadius: 6,
      shadowOffset: { width: 0, height: 2 },
      elevation: 4,
    },
    homeActive: { backgroundColor: c.accent },
    homeEmoji: { fontSize: 26 },
  });
}

import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Image, type ImageSourcePropType, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useGradient } from '@/constants/colors';
import { useLanguage } from '@/hooks/use-language';

/**
 * Gekleurde kop bovenaan elk scherm. `showBack` voor schermen buiten de
 * tabbalk (die hebben geen andere manier om terug te gaan op iOS).
 */
export function ScreenHeader({
  gradient,
  icon,
  iconImage,
  title,
  subtitle,
  showBack,
  children,
}: {
  gradient: [string, string];
  icon?: string;
  /** Plaatje i.p.v. emoji vóór de titel (bv. het planeetje uit het logo op Home). */
  iconImage?: ImageSourcePropType;
  title: string;
  subtitle?: string;
  showBack?: boolean;
  children?: ReactNode;
}) {
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const colors = useGradient(gradient);
  return (
    <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.header, { paddingTop: insets.top + 12 }]}>
      {showBack && (
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} hitSlop={8} style={styles.back}>
          <Text style={styles.backText}>{t.common.back}</Text>
        </Pressable>
      )}
      {iconImage ? (
        <View style={styles.titleRow}>
          <Image source={iconImage} style={styles.iconImage} accessibilityIgnoresInvertColors />
          <Text style={[styles.title, styles.titleFlex]}>{title}</Text>
        </View>
      ) : (
        <Text style={styles.title}>{icon ? `${icon} ${title}` : title}</Text>
      )}
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      {children ? <View style={styles.extra}>{children}</View> : null}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingBottom: 18, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  back: { alignSelf: 'flex-start', marginBottom: 8 },
  backText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  title: { color: '#FFFFFF', fontSize: 24, fontWeight: '800' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  titleFlex: { flexShrink: 1 },
  iconImage: { width: 34, height: 34 },
  subtitle: { color: '#FFFFFF', fontSize: 13, opacity: 0.92, marginTop: 2 },
  extra: { marginTop: 12 },
});

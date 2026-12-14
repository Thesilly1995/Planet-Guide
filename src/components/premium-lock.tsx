import { Link } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, Text } from 'react-native';

import { Card } from '@/components/card';
import { type ThemeColors, useColors } from '@/constants/colors';
import { useLanguage } from '@/hooks/use-language';

/** Kaart op de plek van een Premium-functie, met een link naar het Premium-scherm. */
export function PremiumLock({ title, text }: { title: string; text: string }) {
  const colors = useColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { t } = useLanguage();
  return (
    <Card title={title}>
      <Text style={styles.badge}>{`✨ ${t.premium.locked}`}</Text>
      <Text style={styles.body}>{text}</Text>
      <Link href="/premium" style={styles.link}>
        {t.premium.unlock}
      </Link>
    </Card>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    badge: {
      alignSelf: 'flex-start',
      fontSize: 12,
      fontWeight: '800',
      color: c.accentDark,
      backgroundColor: c.iconBg,
      borderRadius: 999,
      paddingHorizontal: 10,
      paddingVertical: 4,
      overflow: 'hidden',
    },
    body: { fontSize: 14, color: c.ink, lineHeight: 20 },
    link: { color: c.accentDark, fontWeight: '700', fontSize: 14 },
  });
}

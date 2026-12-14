import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { type ThemeColors, useColors } from '@/constants/colors';

/** Horizontale rij "pillen" om tussen opties te kiezen (sub-tabs, filters, taal...). */
export function Segmented<K extends string>({
  options,
  value,
  onChange,
  onDark,
  wrap,
}: {
  options: { key: K; label: string }[];
  value: K;
  onChange: (key: K) => void;
  /** Witte variant voor op een gekleurde kop. */
  onDark?: boolean;
  /** Pillen doorlopen op meerdere regels i.p.v. horizontaal scrollen (alles altijd zichtbaar). */
  wrap?: boolean;
}) {
  const colors = useColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const pills = options.map((opt) => {
    const active = opt.key === value;
    return (
      <Pressable
        key={opt.key}
        onPress={() => onChange(opt.key)}
        style={[styles.pill, onDark ? styles.pillOnDark : null, active && (onDark ? styles.activeOnDark : styles.active)]}>
        <Text style={[styles.text, onDark ? styles.textOnDark : null, active && (onDark ? styles.textActiveOnDark : styles.textActive)]}>
          {opt.label}
        </Text>
      </Pressable>
    );
  });
  if (wrap) return <View style={[styles.row, styles.wrap]}>{pills}</View>;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {pills}
    </ScrollView>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    row: { gap: 6 },
    wrap: { flexDirection: 'row', flexWrap: 'wrap' },
    pill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: c.card, borderWidth: 1, borderColor: c.line },
    pillOnDark: { backgroundColor: 'rgba(255,255,255,0.25)', borderColor: 'transparent' },
    active: { backgroundColor: c.accent, borderColor: c.accent },
    activeOnDark: { backgroundColor: '#FFFFFF' },
    text: { fontSize: 12, fontWeight: '700', color: c.inkSoft },
    textOnDark: { color: '#FFFFFF' },
    textActive: { color: '#FFFFFF' },
    textActiveOnDark: { color: '#2E2A4F' },
  });
}

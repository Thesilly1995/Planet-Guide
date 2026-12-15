import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { type ThemeColors, useColors } from '@/constants/colors';
import { type Neighbour, NEIGHBOURS } from '@/data/neighbours';
import { useLanguage } from '@/hooks/use-language';
import { startOfToday } from '@/lib/birthdays';

export interface CalendarMonth {
  y: number;
  /** 0-11, zoals JavaScript Date. */
  m: number;
}

/** Verjaardagen van de buren per dag in een maand. */
export function birthdaysInMonth(m: number) {
  const byDay = new Map<number, Neighbour[]>();
  for (const n of NEIGHBOURS) {
    if (n.birthday[0] === m + 1) byDay.set(n.birthday[1], [...(byDay.get(n.birthday[1]) ?? []), n]);
  }
  return byDay;
}

/**
 * Maandkalender (ma–zo) met de verjaardagen van de buren en ‹ › om te bladeren.
 * Staat op Home (kaart Buren) en op het burenscherm (tab Agenda).
 */
export function BirthdayCalendar({ onMonthChange }: { onMonthChange?: (month: CalendarMonth) => void }) {
  const colors = useColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { language, t } = useLanguage();
  const today = startOfToday();
  const [month, setMonth] = useState<CalendarMonth>({ y: today.getFullYear(), m: today.getMonth() });

  const first = new Date(month.y, month.m, 1);
  const daysInMonth = new Date(month.y, month.m + 1, 0).getDate();
  const lead = (first.getDay() + 6) % 7; // maandag = eerste kolom
  const cells: (number | null)[] = [...Array(lead).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  const byDay = birthdaysInMonth(month.m);
  // 1 januari 2024 was een maandag.
  const weekdays = Array.from({ length: 7 }, (_, i) =>
    new Date(2024, 0, 1 + i).toLocaleDateString(language, { weekday: 'short' }).replace('.', '')
  );
  const monthTitle = first.toLocaleDateString(language, { month: 'long', year: 'numeric' });
  const shift = (d: number) => {
    const next = { y: month.m + d < 0 ? month.y - 1 : month.m + d > 11 ? month.y + 1 : month.y, m: (month.m + d + 12) % 12 };
    setMonth(next);
    onMonthChange?.(next);
  };
  const isToday = (d: number) => month.y === today.getFullYear() && month.m === today.getMonth() && d === today.getDate();

  return (
    <View>
      <View style={styles.monthRow}>
        <Pressable
          onPress={() => shift(-1)}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={t.neighbours.prev}
          style={styles.monthBtn}>
          <Text style={styles.monthArrow}>‹</Text>
        </Pressable>
        <Text style={styles.monthTitle}>{monthTitle}</Text>
        <Pressable
          onPress={() => shift(1)}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={t.neighbours.next}
          style={styles.monthBtn}>
          <Text style={styles.monthArrow}>›</Text>
        </Pressable>
      </View>
      <View style={styles.grid}>
        {weekdays.map((w, i) => (
          <Text key={`w${i}`} style={styles.weekday}>
            {w}
          </Text>
        ))}
        {cells.map((d, i) => {
          const people = d ? byDay.get(d) : undefined;
          return (
            <View key={i} style={[styles.cell, people && styles.cellBirthday, d && isToday(d) ? styles.cellToday : null]}>
              {d ? <Text style={[styles.cellDay, people && styles.cellDayBirthday]}>{d}</Text> : null}
              {people ? (
                <Text style={styles.cellName} numberOfLines={1}>
                  {people.length > 1 ? `🎂×${people.length}` : people[0].name}
                </Text>
              ) : null}
            </View>
          );
        })}
      </View>
    </View>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    monthRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
    monthBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: c.iconBg, alignItems: 'center', justifyContent: 'center' },
    monthArrow: { fontSize: 22, fontWeight: '800', color: c.accentDark, lineHeight: 24 },
    monthTitle: { fontSize: 16, fontWeight: '800', color: c.ink, textTransform: 'capitalize' },
    grid: { flexDirection: 'row', flexWrap: 'wrap' },
    weekday: {
      width: `${100 / 7}%`,
      textAlign: 'center',
      fontSize: 11,
      fontWeight: '700',
      color: c.inkSoft,
      paddingVertical: 4,
      textTransform: 'capitalize',
    },
    cell: { width: `${100 / 7}%`, aspectRatio: 0.85, alignItems: 'center', justifyContent: 'flex-start', paddingTop: 4, borderRadius: 10 },
    cellBirthday: { backgroundColor: c.noteBg },
    cellToday: { borderWidth: 2, borderColor: c.accent },
    cellDay: { fontSize: 13, color: c.ink, fontWeight: '600' },
    cellDayBirthday: { color: c.noteText, fontWeight: '800' },
    cellName: { fontSize: 9, color: c.noteText, fontWeight: '700', marginTop: 2, paddingHorizontal: 1 },
  });
}

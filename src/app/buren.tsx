import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/card';
import { ScreenHeader } from '@/components/screen-header';
import { type ThemeColors, useColors } from '@/constants/colors';
import { type Neighbour, NEIGHBOURS } from '@/data/neighbours';
import { useBottomSpace } from '@/hooks/use-bottom-space';
import { useLanguage } from '@/hooks/use-language';
import { useProgress } from '@/hooks/use-progress';
import { daysUntilBirthday, formatBirthday, NEIGHBOUR_PROGRESS_ID, startOfToday, upcomingBirthdays } from '@/lib/birthdays';
import { tr } from '@/lib/localize';

const MAX_LEVEL = 20;
const REGION_NAME = { hexia: 'Hexia', taffeh: 'Taffeh', norvan: 'Norvan' } as const;

type Tab = 'list' | 'agenda';

/** Buren: verjaardag, waar ze van houden en je vriendschapslevel; plus een verjaardagsagenda. */
export default function NeighboursScreen() {
  const colors = useColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { t } = useLanguage();
  const bottomSpace = useBottomSpace();
  const params = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<Tab>(params.tab === 'agenda' ? 'agenda' : 'list');

  return (
    <View style={styles.screen}>
      <ScreenHeader gradient={['#5CCBAF', '#8EC9FF']} icon="🏡" title={t.neighbours.title} subtitle={t.neighbours.subtitle} showBack />
      <View style={styles.tabs}>
        {(['list', 'agenda'] as const).map((key) => (
          <Pressable
            key={key}
            onPress={() => setTab(key)}
            style={[styles.tab, tab === key && styles.tabOn]}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === key }}>
            <Text style={[styles.tabText, tab === key && styles.tabTextOn]}>
              {key === 'list' ? `🏡 ${t.neighbours.tabList}` : `📅 ${t.neighbours.tabAgenda}`}
            </Text>
          </Pressable>
        ))}
      </View>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottomSpace }]}>
        {tab === 'list' ? <NeighbourList styles={styles} /> : <Agenda styles={styles} />}
      </ScrollView>
    </View>
  );
}

type Styles = ReturnType<typeof makeStyles>;

function NeighbourList({ styles }: { styles: Styles }) {
  const { t } = useLanguage();
  const { getStatus } = useProgress();
  const withBond = NEIGHBOURS.filter((n) => n.bond);
  const withoutBond = NEIGHBOURS.filter((n) => !n.bond);
  const friends = withBond.filter((n) => getStatus(NEIGHBOUR_PROGRESS_ID, n.id) > 0).length;

  return (
    <>
      <Text style={styles.hint}>{t.neighbours.friends(friends, withBond.length)}</Text>
      {withBond.map((n) => (
        <NeighbourCard key={n.id} neighbour={n} styles={styles} />
      ))}
      <Text style={styles.section}>{`🚪 ${t.neighbours.noBond}`}</Text>
      <Text style={styles.hint}>{t.neighbours.noBondHint}</Text>
      {withoutBond.map((n) => (
        <NeighbourCard key={n.id} neighbour={n} styles={styles} />
      ))}
    </>
  );
}

function NeighbourCard({ neighbour: n, styles }: { neighbour: Neighbour; styles: Styles }) {
  const { language, t } = useLanguage();
  const { getStatus, setStatus } = useProgress();
  const level = getStatus(NEIGHBOUR_PROGRESS_ID, n.id);
  const days = daysUntilBirthday(n.birthday);
  const join = (list: Neighbour['likes']) => list.map((x) => tr(x, language)).join(' · ');
  const setLevel = (v: number) => setStatus(NEIGHBOUR_PROGRESS_ID, n.id, Math.max(0, Math.min(MAX_LEVEL, v)));

  return (
    <Card>
      <View style={styles.headRow}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{n.name.charAt(0)}</Text>
        </View>
        <View style={styles.headText}>
          <Text style={styles.name}>
            {n.name}
            {n.nick ? <Text style={styles.nick}>{`  “${tr(n.nick, language)}”`}</Text> : null}
          </Text>
          <Text style={styles.muted}>
            {`🎂 ${formatBirthday(language, n.birthday)}`}
            {n.home ? `  ·  🏠 ${tr(n.home, language)}${n.region ? `, ${REGION_NAME[n.region]}` : ''}` : ''}
          </Text>
        </View>
      </View>
      {days === 0 ? <Text style={styles.todayBadge}>{`🎂 ${t.neighbours.today}`}</Text> : null}

      {n.bond ? (
        <>
          <Text style={styles.label}>{`❤️ ${t.neighbours.loves}`}</Text>
          {n.loves.length === 0 ? (
            <Text style={styles.muted}>{t.neighbours.lovesUnknown}</Text>
          ) : (
            <View style={styles.chips}>
              {n.loves.map((l) => (
                <View key={l.name.en} style={styles.chip}>
                  <Text style={styles.chipText}>{tr(l.name, language)}</Text>
                  {l.note ? <Text style={styles.chipNote}>{tr(l.note, language)}</Text> : null}
                </View>
              ))}
            </View>
          )}
          {n.likes.length > 0 ? (
            <Text style={styles.body}>
              <Text style={styles.labelInline}>{`👍 ${t.neighbours.likes}: `}</Text>
              {join(n.likes)}
            </Text>
          ) : null}
          {n.dislikes.length > 0 ? (
            <Text style={styles.body}>
              <Text style={styles.labelInline}>{`👎 ${t.neighbours.dislikes}: `}</Text>
              {join(n.dislikes)}
            </Text>
          ) : null}
          <View style={styles.levelRow}>
            <Text style={[styles.label, styles.levelLabel]}>{`🤝 ${t.neighbours.level}`}</Text>
            <Pressable
              onPress={() => setLevel(level - 1)}
              disabled={level <= 0}
              style={[styles.stepBtn, level <= 0 && styles.stepBtnOff]}
              accessibilityRole="button"
              accessibilityLabel={`${n.name}: ${t.neighbours.levelDown}`}>
              <Text style={styles.stepText}>−</Text>
            </Pressable>
            <Text style={styles.levelValue} accessibilityLabel={`${t.neighbours.level} ${level}`}>
              {level}
            </Text>
            <Pressable
              onPress={() => setLevel(level + 1)}
              disabled={level >= MAX_LEVEL}
              style={[styles.stepBtn, level >= MAX_LEVEL && styles.stepBtnOff]}
              accessibilityRole="button"
              accessibilityLabel={`${n.name}: ${t.neighbours.levelUp}`}>
              <Text style={styles.stepText}>+</Text>
            </Pressable>
          </View>
        </>
      ) : null}
    </Card>
  );
}

function Agenda({ styles }: { styles: Styles }) {
  const { language, t } = useLanguage();
  const today = startOfToday();
  const [month, setMonth] = useState({ y: today.getFullYear(), m: today.getMonth() });
  const upcoming = upcomingBirthdays(NEIGHBOURS, today).slice(0, 4);

  const first = new Date(month.y, month.m, 1);
  const daysInMonth = new Date(month.y, month.m + 1, 0).getDate();
  const lead = (first.getDay() + 6) % 7; // maandag = eerste kolom
  const cells: (number | null)[] = [...Array(lead).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  const byDay = new Map<number, Neighbour[]>();
  for (const n of NEIGHBOURS) {
    if (n.birthday[0] === month.m + 1) byDay.set(n.birthday[1], [...(byDay.get(n.birthday[1]) ?? []), n]);
  }
  const inMonth = [...byDay.entries()].sort((a, b) => a[0] - b[0]);
  // 1 januari 2024 was een maandag.
  const weekdays = Array.from({ length: 7 }, (_, i) =>
    new Date(2024, 0, 1 + i).toLocaleDateString(language, { weekday: 'short' }).replace('.', '')
  );
  const monthTitle = first.toLocaleDateString(language, { month: 'long', year: 'numeric' });
  const shift = (d: number) => setMonth(({ y, m }) => ({ y: m + d < 0 ? y - 1 : m + d > 11 ? y + 1 : y, m: (m + d + 12) % 12 }));
  const isToday = (d: number) => month.y === today.getFullYear() && month.m === today.getMonth() && d === today.getDate();

  return (
    <>
      <Card title={`🎂 ${t.neighbours.upcoming}`}>
        {upcoming.map(({ neighbour: n, days }) => (
          <View key={n.id} style={styles.upRow}>
            <Text style={styles.upName}>{n.name}</Text>
            <Text style={[styles.muted, days === 0 && styles.todayText]}>
              {days === 0
                ? t.neighbours.today
                : `${formatBirthday(language, n.birthday)} · ${days === 1 ? t.neighbours.tomorrow : t.neighbours.inDays(days)}`}
            </Text>
          </View>
        ))}
      </Card>

      <Card>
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
      </Card>

      <Card title={`📅 ${t.neighbours.thisMonth}`}>
        {inMonth.length === 0 ? (
          <Text style={styles.muted}>{t.neighbours.noneThisMonth}</Text>
        ) : (
          inMonth.flatMap(([day, people]) =>
            people.map((n) => (
              <View key={n.id} style={styles.upRow}>
                <Text style={styles.upName}>{n.name}</Text>
                <Text style={styles.muted}>{formatBirthday(language, [month.m + 1, day])}</Text>
              </View>
            ))
          )
        )}
      </Card>
    </>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.bg },
    content: { padding: 16, gap: 12 },
    tabs: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingTop: 12 },
    tab: {
      flex: 1,
      paddingVertical: 9,
      borderRadius: 999,
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.line,
      alignItems: 'center',
    },
    tabOn: { backgroundColor: c.accent, borderColor: c.accent },
    tabText: { fontSize: 14, fontWeight: '700', color: c.ink },
    tabTextOn: { color: '#FFFFFF' },
    hint: { fontSize: 13, color: c.inkSoft, textAlign: 'center' },
    section: { fontSize: 13, fontWeight: '800', color: c.inkSoft, textTransform: 'uppercase', marginTop: 8 },
    muted: { fontSize: 13, color: c.inkSoft },
    body: { fontSize: 13, color: c.ink, marginTop: 6, lineHeight: 19 },
    headRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: c.iconBg, alignItems: 'center', justifyContent: 'center' },
    avatarText: { fontSize: 20, fontWeight: '800', color: c.accentDark },
    headText: { flex: 1, minWidth: 0, gap: 2 },
    name: { fontSize: 17, fontWeight: '800', color: c.ink },
    nick: { fontSize: 13, fontWeight: '600', color: c.inkSoft, fontStyle: 'italic' },
    todayBadge: {
      alignSelf: 'flex-start',
      marginTop: 8,
      backgroundColor: c.noteBg,
      borderColor: c.noteBorder,
      borderWidth: 1,
      color: c.noteText,
      fontWeight: '800',
      fontSize: 13,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 999,
      overflow: 'hidden',
    },
    label: { fontSize: 12, fontWeight: '800', color: c.inkSoft, marginTop: 10, marginBottom: 4 },
    labelInline: { fontWeight: '800', color: c.inkSoft },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    chip: {
      backgroundColor: c.surfaceSoft,
      borderColor: c.line,
      borderWidth: 1,
      borderRadius: 12,
      paddingHorizontal: 10,
      paddingVertical: 5,
    },
    chipText: { fontSize: 13, fontWeight: '700', color: c.ink },
    chipNote: { fontSize: 11, color: c.inkSoft },
    levelRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      marginTop: 10,
      paddingTop: 10,
      borderTopWidth: 1,
      borderTopColor: c.line,
    },
    levelLabel: { flex: 1, marginTop: 0, marginBottom: 0, fontSize: 13 },
    stepBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' },
    stepBtnOff: { opacity: 0.35 },
    stepText: { color: '#FFFFFF', fontSize: 20, fontWeight: '800', lineHeight: 22 },
    levelValue: { minWidth: 28, textAlign: 'center', fontSize: 18, fontWeight: '800', color: c.ink },
    upRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, paddingVertical: 4 },
    upName: { fontSize: 15, fontWeight: '700', color: c.ink },
    todayText: { color: c.noteText, fontWeight: '800' },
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

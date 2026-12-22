import { type Href, router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { ScreenHeader } from '@/components/screen-header';
import { type ThemeColors, useColors } from '@/constants/colors';
import { COLLECTIONS } from '@/data/collections';
import { NEIGHBOURS } from '@/data/neighbours';
import { useLanguage } from '@/hooks/use-language';
import { tr } from '@/lib/localize';
import { collectionLink } from '@/lib/omnidex';

const MAX_RESULTS = 80;

interface Result {
  key: string;
  emoji: string;
  name: string;
  where: string;
  href: Href;
}

/**
 * Zoeken in alles: items van alle collecties (naam in de gekozen taal én Engels, plus de extra
 * zoektermen zoals ingrediënten) en de buren. Tik op een resultaat opent het item.
 */
export default function SearchScreen() {
  const colors = useColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { language, t } = useLanguage();
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();

  const results = useMemo<Result[]>(() => {
    if (q.length < 2) return [];
    const out: Result[] = [];
    for (const n of NEIGHBOURS) {
      const nick = n.nick ? tr(n.nick, language) : '';
      if (n.name.toLowerCase().includes(q) || nick.toLowerCase().includes(q)) {
        out.push({ key: `buur-${n.id}`, emoji: '🏡', name: n.name, where: t.neighbours.title, href: '/buren' });
      }
    }
    for (const c of COLLECTIONS) {
      const title = tr(c.shortTitle ?? c.title, language);
      for (const item of c.items) {
        const name = tr(item.name, language);
        if (name.toLowerCase().includes(q) || item.name.en.toLowerCase().includes(q) || item.search?.includes(q)) {
          out.push({
            key: `${c.id}-${item.id}`,
            emoji: item.emoji ?? c.icon,
            name,
            where: title,
            href: collectionLink(c.id, item.id),
          });
        }
      }
    }
    // Namen die met de zoekterm beginnen eerst.
    return out.sort((a, b) => Number(!a.name.toLowerCase().startsWith(q)) - Number(!b.name.toLowerCase().startsWith(q)));
  }, [q, language, t]);

  return (
    <View style={styles.screen}>
      <ScreenHeader gradient={['#8C7BFF', '#6EB7FF']} icon="🔍" title={t.search.title} subtitle={t.search.subtitle} showBack />
      <View style={styles.searchWrap}>
        <TextInput
          style={styles.input}
          value={query}
          onChangeText={setQuery}
          placeholder={t.search.placeholder}
          placeholderTextColor={colors.inkSoft}
          autoFocus
          autoCorrect={false}
          returnKeyType="search"
          clearButtonMode="while-editing"
          accessibilityLabel={t.search.title}
        />
        <Text style={styles.hint}>
          {q.length < 2 ? t.search.hint : results.length === 0 ? t.search.none(query.trim()) : t.search.count(results.length)}
        </Text>
      </View>
      <FlatList
        data={results.slice(0, MAX_RESULTS)}
        keyExtractor={(r) => r.key}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.list}
        renderItem={({ item: r }) => (
          <Pressable
            onPress={() => router.push(r.href)}
            style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
            accessibilityRole="button">
            <View style={styles.icon}>
              <Text style={styles.emoji}>{r.emoji}</Text>
            </View>
            <View style={styles.text}>
              <Text style={styles.name} numberOfLines={1}>
                {r.name}
              </Text>
              <Text style={styles.where} numberOfLines={1}>
                {r.where}
              </Text>
            </View>
            <Text style={styles.chevron}>›</Text>
          </Pressable>
        )}
      />
    </View>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.bg },
    searchWrap: { paddingHorizontal: 16, paddingTop: 16, gap: 8 },
    input: {
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 14,
      paddingHorizontal: 14,
      paddingVertical: 12,
      fontSize: 16,
      color: c.ink,
    },
    hint: { fontSize: 13, color: c.inkSoft, textAlign: 'center' },
    list: { padding: 16, gap: 8 },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      backgroundColor: c.card,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: c.line,
      padding: 10,
    },
    rowPressed: { opacity: 0.7 },
    icon: { width: 40, height: 40, borderRadius: 12, backgroundColor: c.iconBg, alignItems: 'center', justifyContent: 'center' },
    emoji: { fontSize: 20 },
    text: { flex: 1, minWidth: 0, gap: 1 },
    name: { fontSize: 15, fontWeight: '700', color: c.ink },
    where: { fontSize: 12, color: c.inkSoft },
    chevron: { fontSize: 22, color: c.inkSoft, fontWeight: '600' },
  });
}

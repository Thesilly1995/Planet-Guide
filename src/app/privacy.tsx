import { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { DisclaimerBox } from '@/components/disclaimer-box';
import { ScreenHeader } from '@/components/screen-header';
import { type ThemeColors, useColors } from '@/constants/colors';
import privacy from '@/data/privacy-content.json';
import { useLanguage } from '@/hooks/use-language';

/**
 * Privacybeleid in de app. Bron: src/data/privacy-content.json (NL + EN; andere
 * talen zien de Engelse versie). Dezelfde tekst staat als webpagina in
 * public/privacy-policy.html — die link gebruik je in de stores.
 */
export default function PrivacyScreen() {
  const colors = useColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { language, t } = useLanguage();
  const lang = language === 'nl' ? 'nl' : 'en';
  return (
    <View style={styles.screen}>
      <ScreenHeader gradient={['#8C7BFF', '#8EC9FF']} icon="🔒" title={t.privacy.title} subtitle={privacy.updated[lang]} showBack />
      <ScrollView contentContainerStyle={styles.content}>
        <DisclaimerBox text={privacy.intro[lang]} />
        {privacy.sections[lang].map((section, i) => (
          <View key={section.title} style={styles.section}>
            <Text style={styles.title}>{`${i + 1}. ${section.title}`}</Text>
            {'paragraphs' in section &&
              section.paragraphs?.map((p) => (
                <Text key={p} style={styles.body}>
                  {p}
                </Text>
              ))}
            {'bullets' in section &&
              section.bullets?.map((b) => (
                <Text key={b} style={styles.body}>
                  {`•  ${b}`}
                </Text>
              ))}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.bg },
    content: { padding: 16, gap: 16 },
    section: { gap: 6 },
    title: { fontSize: 16, fontWeight: '800', color: c.accentDark },
    body: { fontSize: 14, color: c.ink, lineHeight: 21 },
  });
}

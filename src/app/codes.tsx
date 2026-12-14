import * as Clipboard from 'expo-clipboard';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/card';
import { ScreenHeader } from '@/components/screen-header';
import { type ThemeColors, useColors } from '@/constants/colors';
import { useBottomSpace } from '@/hooks/use-bottom-space';
import { useCodes } from '@/hooks/use-codes';
import { useLanguage } from '@/hooks/use-language';
import { tr } from '@/lib/localize';

/** Alle actieve codes: kopiëren en afvinken (ingewisseld). Bereikbaar via de Codes-kaart op Home. */
export default function CodesScreen() {
  const colors = useColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { language, t } = useLanguage();
  const bottomSpace = useBottomSpace();
  const { codes, isRedeemed, toggleRedeemed } = useCodes();
  const [copied, setCopied] = useState<string | null>(null);
  const formatDate = (iso: string) => new Date(iso).toLocaleDateString(language, { day: 'numeric', month: 'long' });

  const copy = async (code: string) => {
    await Clipboard.setStringAsync(code);
    setCopied(code);
    setTimeout(() => setCopied((c) => (c === code ? null : c)), 1500);
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader gradient={['#FFB38A', '#FF8FA3']} icon="🎁" title={t.codes.title} subtitle={t.codes.subtitle} showBack />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottomSpace }]}>
        <Text style={styles.hint}>{t.codes.hint}</Text>
        <Card>
          {codes.length === 0 ? (
            <Text style={styles.muted}>{t.codes.none}</Text>
          ) : (
            codes.map((c) => (
              <View key={c.code} style={[styles.codeRow, isRedeemed(c.code) && styles.codeRowDone]}>
                <Pressable
                  onPress={() => toggleRedeemed(c.code)}
                  hitSlop={8}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: isRedeemed(c.code) }}
                  accessibilityLabel={`${c.code}: ${t.home.redeemed}`}
                  style={[styles.check, isRedeemed(c.code) && styles.checkOn]}>
                  {isRedeemed(c.code) ? <Text style={styles.checkMark}>✓</Text> : null}
                </Pressable>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.code, isRedeemed(c.code) && styles.codeDone]} selectable>
                    {c.code}
                  </Text>
                  {c.reward || c.expires || isRedeemed(c.code) ? (
                    <Text style={styles.muted}>
                      {[
                        isRedeemed(c.code) ? `✓ ${t.home.redeemed}` : null,
                        c.reward ? tr(c.reward, language) : null,
                        c.expires ? t.home.expires(formatDate(c.expires)) : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </Text>
                  ) : null}
                </View>
                <Pressable style={styles.copyButton} onPress={() => copy(c.code)}>
                  <Text style={styles.copyText}>{copied === c.code ? t.home.copied : t.home.copy}</Text>
                </Pressable>
              </View>
            ))
          )}
        </Card>
      </ScrollView>
    </View>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.bg },
    content: { padding: 16, gap: 12 },
    hint: { fontSize: 13, color: c.inkSoft, textAlign: 'center' },
    muted: { fontSize: 13, color: c.inkSoft, fontWeight: '400' },
    codeRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 4 },
    codeRowDone: { opacity: 0.55 },
    check: { width: 24, height: 24, borderRadius: 7, borderWidth: 2, borderColor: c.line, alignItems: 'center', justifyContent: 'center' },
    checkOn: { backgroundColor: c.mint, borderColor: c.mint },
    checkMark: { color: '#FFFFFF', fontWeight: '900', fontSize: 14 },
    codeDone: { textDecorationLine: 'line-through' },
    code: { fontSize: 16, fontWeight: '800', color: c.ink, letterSpacing: 1 },
    copyButton: { backgroundColor: c.accent, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
    copyText: { color: '#FFFFFF', fontWeight: '700', fontSize: 12 },
  });
}

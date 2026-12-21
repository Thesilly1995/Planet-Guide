import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Segmented } from '@/components/segmented';
import { type ThemeColors, useColors } from '@/constants/colors';
import { useLanguage } from '@/hooks/use-language';
import { type Server, SERVERS, useServer } from '@/hooks/use-server';
import { LANGUAGES } from '@/i18n/strings';

export const SERVER_EMOJI: Record<Server, string> = { america: '🌎', europe: '🌍', asia: '🌏', 'tw-hk-mo': '🏮' };

/** Welkomstscherm bij de eerste start: speler kiest taal en server (later te wijzigen bij Profiel). */
export function ServerWelcome() {
  const colors = useColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const { language, setLanguage, t } = useLanguage();
  const { setServer } = useServer();
  const [choice, setChoice] = useState<Server | null>(null);

  return (
    <View style={[StyleSheet.absoluteFill, styles.overlay]}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 32, paddingBottom: insets.bottom + 32 }]}>
        <Text style={styles.logo}>🪐</Text>
        <Text style={styles.appName}>{t.appName}</Text>
        <Text style={styles.title}>{t.server.title}</Text>
        <Text style={styles.question}>{t.server.question}</Text>

        <View style={styles.options}>
          {SERVERS.map((s) => {
            const active = choice === s;
            return (
              <Pressable
                key={s}
                accessibilityRole="radio"
                accessibilityState={{ checked: active }}
                onPress={() => setChoice(s)}
                style={[styles.option, active && styles.optionActive]}>
                <Text style={styles.optionEmoji}>{SERVER_EMOJI[s]}</Text>
                <Text style={[styles.optionText, active && styles.optionTextActive]}>{t.server.names[s]}</Text>
                <Text style={[styles.check, active && styles.checkActive]}>{active ? '●' : '○'}</Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.later}>{t.server.later}</Text>

        <Pressable
          accessibilityRole="button"
          disabled={!choice}
          onPress={() => choice && setServer(choice)}
          style={[styles.button, !choice && styles.buttonDisabled]}>
          <Text style={styles.buttonText}>{t.server.continue}</Text>
        </Pressable>

        <Text style={styles.langLabel}>{t.server.language}</Text>
        <Segmented wrap options={LANGUAGES.map((l) => ({ key: l.code, label: l.native }))} value={language} onChange={setLanguage} />
      </ScrollView>
    </View>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    overlay: { backgroundColor: c.bg, zIndex: 100 },
    content: { paddingHorizontal: 24, alignItems: 'stretch' },
    logo: { fontSize: 56, textAlign: 'center' },
    appName: { fontSize: 15, fontWeight: '700', color: c.accentDark, textAlign: 'center', marginTop: 4 },
    title: { fontSize: 26, fontWeight: '800', color: c.ink, textAlign: 'center', marginTop: 16 },
    question: { fontSize: 15, color: c.inkSoft, textAlign: 'center', marginTop: 6, marginBottom: 20 },
    options: { gap: 10 },
    option: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      backgroundColor: c.card,
      borderWidth: 2,
      borderColor: c.line,
      borderRadius: 16,
      paddingVertical: 14,
      paddingHorizontal: 16,
    },
    optionActive: { borderColor: c.accent, backgroundColor: c.iconBg },
    optionEmoji: { fontSize: 26 },
    optionText: { flex: 1, fontSize: 17, fontWeight: '600', color: c.ink },
    optionTextActive: { color: c.accentDark },
    check: { fontSize: 18, color: c.line },
    checkActive: { color: c.accent },
    later: { fontSize: 13, color: c.inkSoft, textAlign: 'center', marginTop: 16 },
    button: { backgroundColor: c.accent, borderRadius: 16, paddingVertical: 15, alignItems: 'center', marginTop: 16 },
    buttonDisabled: { opacity: 0.4 },
    buttonText: { color: '#FFFFFF', fontSize: 17, fontWeight: '700' },
    langLabel: { fontSize: 13, fontWeight: '600', color: c.inkSoft, marginTop: 28, marginBottom: 8, textAlign: 'center' },
  });
}

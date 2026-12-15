import { useMemo } from 'react';
import { Alert, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { Card } from '@/components/card';
import { PremiumLock } from '@/components/premium-lock';
import { ScreenHeader } from '@/components/screen-header';
import { type ThemeColors, useColors } from '@/constants/colors';
import { useBottomSpace } from '@/hooks/use-bottom-space';
import { useLanguage } from '@/hooks/use-language';
import { useNotifications } from '@/hooks/use-notifications';
import { usePremium } from '@/hooks/use-premium';

/** Meldingsinstellingen. Updatemelding gratis en altijd aan; de rest Premium. Alleen iOS/Android; op web een uitleg. */
export default function NotificationsScreen() {
  const colors = useColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { t } = useLanguage();
  const { premium } = usePremium();
  const notifications = useNotifications();
  const bottomSpace = useBottomSpace();

  return (
    <View style={styles.screen}>
      <ScreenHeader
        gradient={['#8C7BFF', '#7ED9A6']}
        icon="🔔"
        title={t.notifications.title}
        subtitle={t.premium.featNotifications}
        showBack
      />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottomSpace }]}>
        {!notifications.supported ? (
          <Card>
            <Text style={styles.body}>{t.premium.webOnly}</Text>
          </Card>
        ) : (
          <>
            {/* Gratis voor iedereen en niet uit te zetten: iedereen moet de juiste versie hebben. */}
            <Card>
              <Text style={styles.body}>{t.notifications.updatesAlways}</Text>
            </Card>
            {!premium ? (
              <PremiumLock title={`🔔 ${t.notifications.title}`} text={t.notifications.lockedRest} />
            ) : (
              <Card>
                <Text style={styles.muted}>{t.notifications.intro}</Text>
                {(['codes', 'birthdays', 'cloudReminder'] as const).map((key) => (
                  <View key={key} style={styles.switchRow}>
                    <Text style={[styles.body, styles.switchLabel]}>{t.notifications[key]}</Text>
                    <Switch
                      value={notifications.settings[key]}
                      onValueChange={async (value) => {
                        const ok = await notifications.setSetting(key, value);
                        if (!ok) Alert.alert(t.notifications.title, t.notifications.denied);
                      }}
                    />
                  </View>
                ))}
                <Text style={styles.note}>{t.notifications.note}</Text>
              </Card>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

function makeStyles(c: ThemeColors) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.bg },
    content: { padding: 16, gap: 12 },
    body: { fontSize: 14, color: c.ink, lineHeight: 20 },
    muted: { fontSize: 13, color: c.inkSoft },
    switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    switchLabel: { flex: 1 },
    note: { fontSize: 12, color: c.inkSoft, lineHeight: 17 },
  });
}
